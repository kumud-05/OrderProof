import mongoose from "mongoose";
import { auditFilterSchema } from "../validators/auditSchemas.js";

const actorId = (user) => user.id ?? user._id;

const applyAccessibleScope = (query, user, orderIds) => {
  if (user.role === "Admin") return query;
  const clauses = [{ actor: actorId(user) }];
  if (orderIds.length) {
    clauses.push({
      $or: [
        { entityType: "Order", entityId: { $in: orderIds } },
        { "metadata.orderId": { $in: orderIds.map((id) => id.toString()) } },
      ],
    });
  }
  query.$and = [...(query.$and ?? []), { $or: clauses }];
  return query;
};

const validationError = (res, result) =>
  res.status(400).json({
    success: false,
    message: "Invalid audit history filters.",
    errors: result.error.issues.map(({ path, message }) => ({
      field: path.join("."),
      message,
    })),
  });

export const createAuditController = ({ AuditLog, Order }) => {
  const orderActivityActions = [
    "ORDER_CREATED",
    "ORDER_UPDATED",
    "ORDER_STATUS_CHANGED",
    "ORDER_ARCHIVED",
    "ORDER_RESTORED",
    "ORDER_DELETED",
    "REVISION_CREATED",
    "REVISION_APPROVED",
    "REVISION_REJECTED",
  ];

  const visibleOrderIds = async (user) => {
    if (user.role === "Admin") return [];
    const scope = user.role === "Customer"
      ? { customer: actorId(user), deletedAt: null }
      : { createdBy: actorId(user), deletedAt: null };
    const orders = await Order.find(scope).select("_id");
    return orders.map((order) => order._id);
  };

  const list = async (req, res, next) => {
    const parsed = auditFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed);
    try {
      const { page, limit, actor, action, entityType, from, to } = parsed.data;
      const query = {};
      if (actor) query.actor = actor;
      if (action) query.action = action;
      if (entityType) query.entityType = entityType;
      if (from || to) {
        query.timestamp = {};
        if (from) query.timestamp.$gte = new Date(from);
        if (to) query.timestamp.$lte = new Date(to);
      }
      applyAccessibleScope(query, req.user, await visibleOrderIds(req.user));

      const [logs, total] = await Promise.all([
        AuditLog.find(query)
          .populate("actor", "name role")
          .sort({ timestamp: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        AuditLog.countDocuments(query),
      ]);

      return res.status(200).json({
        success: true,
        logs,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (error) {
      return next(error);
    }
  };

  const orderHistory = async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    const parsed = auditFilterSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed);
    try {
      const orderQuery = { _id: req.params.orderId };
      if (req.user.role === "Customer") orderQuery.customer = actorId(req.user);
      if (req.user.role === "Staff") orderQuery.createdBy = actorId(req.user);
      if (req.user.role !== "Admin") orderQuery.isArchived = false;
      orderQuery.deletedAt = null;
      const order = await Order.findOne(orderQuery).select("_id");
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }

      const { page, limit, actor, action, entityType, from, to } = parsed.data;
      const query = {
        $or: [
          { entityType: "Order", entityId: order._id },
          { "metadata.orderId": order._id.toString() },
        ],
        action: { $in: orderActivityActions },
      };
      if (actor) query.actor = actor;
      if (action) {
        query.action = orderActivityActions.includes(action)
          ? action
          : { $in: [] };
      }
      if (entityType) {
        query.entityType = ["Order", "Revision"].includes(entityType)
          ? entityType
          : { $in: [] };
      }
      if (from || to) {
        query.timestamp = {};
        if (from) query.timestamp.$gte = new Date(from);
        if (to) query.timestamp.$lte = new Date(to);
      }

      const [logs, total] = await Promise.all([
        AuditLog.find(query)
          .populate("actor", "name role")
          .sort({ timestamp: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        AuditLog.countDocuments(query),
      ]);
      return res.status(200).json({
        success: true,
        logs,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (error) {
      return next(error);
    }
  };

  return { list, orderHistory };
};
