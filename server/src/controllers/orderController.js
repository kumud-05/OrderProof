import mongoose from "mongoose";
import { listOrderSchema } from "../validators/orderSchemas.js";

const publicUser = (user) => {
  if (!user) return null;
  return {
    id: user.id ?? user._id?.toString(),
    name: user.name,
    email: user.email,
  };
};

export const createOrderController = ({ Order, User, Revision, audit = async () => {} }) => {
  const applyScope = (query, actor) => {
    if (actor.role === "Customer") query.customer = actor.id ?? actor._id;
    if (actor.role === "Staff") query.createdBy = actor.id ?? actor._id;
    return query;
  };

  const findAccessibleOrder = async (id, actor) => {
    if (!mongoose.isValidObjectId(id)) return null;
    const query = applyScope({ _id: id, deletedAt: null }, actor);
    if (actor.role !== "Admin") query.isArchived = false;
    const orderQuery = Order.findOne(query);
    if (typeof orderQuery.select === "function") {
      orderQuery.select("+revisionVersionCounter");
    }
    return orderQuery.populate([
      { path: "customer", select: "name email" },
      { path: "createdBy", select: "name email" },
    ]);
  };

  const list = async (req, res, next) => {
    const parsed = listOrderSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination or filter parameters.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { page, limit, search, status, archived, deleted } = parsed.data;
    const query = applyScope({}, req.user);
    if (deleted === "true") {
      if (req.user.role !== "Admin") {
        return res.status(403).json({
          success: false,
          message: "Only Admin users can view deleted orders.",
        });
      }
      query.deletedAt = { $ne: null };
    } else {
      query.deletedAt = null;
    }
    query.isArchived = archived === "true";
    if (archived === "true" && req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Only Admin users can view archived orders.",
      });
    }
    if (status) query.status = status;
    if (search) {
      const literalSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: literalSearch, $options: "i" } },
        { description: { $regex: literalSearch, $options: "i" } },
        { orderNumber: { $regex: literalSearch, $options: "i" } },
      ];
    }

    try {
      const ordersQuery = Order.find(query);
      if (typeof ordersQuery.select === "function") {
        ordersQuery.select("+revisionVersionCounter");
      }
      const [orders, total] = await Promise.all([
        ordersQuery
          .populate("customer", "name email")
          .populate("createdBy", "name email")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Order.countDocuments(query),
      ]);

      return res.status(200).json({
        success: true,
        orders,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      return next(error);
    }
  };

  const customers = async (_req, res, next) => {
    try {
      const users = await User.find({ role: "Customer" })
        .select("name email")
        .sort({ name: 1 });
      return res.status(200).json({ success: true, customers: users });
    } catch (error) {
      return next(error);
    }
  };

  const create = async (req, res, next) => {
    const customerId = req.validatedBody.customerId;
    try {
      const customer = await User.findOne({ _id: customerId, role: "Customer" });
      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "The selected customer could not be found.",
        });
      }

      const order = await Order.create({
        ...req.validatedBody,
        customer: customerId,
        createdBy: req.user.id ?? req.user._id,
        deadline: new Date(req.validatedBody.deadline),
      });
      await audit({
        actor: req.user.id ?? req.user._id,
        action: "ORDER_CREATED",
        entityType: "Order",
        entityId: order._id,
        description: `Order ${order.orderNumber} created.`,
        metadata: { orderId: order._id.toString() },
      });
      const populated = await Order.findById(order._id)
        .populate("customer", "name email")
        .populate("createdBy", "name email");

      return res.status(201).json({
        success: true,
        order: populated,
      });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "An order with this number already exists.",
        });
      }
      return next(error);
    }
  };

  const detail = async (req, res, next) => {
    try {
      const order = await findAccessibleOrder(req.params.orderId, req.user);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  const update = async (req, res, next) => {
    try {
      const order = await findAccessibleOrder(req.params.orderId, req.user);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }
      if (req.validatedBody.customerId) {
        const customer = await User.findOne({
          _id: req.validatedBody.customerId,
          role: "Customer",
        });
        if (!customer) {
          return res.status(404).json({
            success: false,
            message: "The selected customer could not be found.",
          });
        }
      }

      const updates = { ...req.validatedBody };
      if (updates.customerId) {
        updates.customer = updates.customerId;
        delete updates.customerId;
      }
      if (updates.deadline) updates.deadline = new Date(updates.deadline);

      Object.assign(order, updates);
      await order.save();
      await audit({
        actor: req.user.id ?? req.user._id,
        action: "ORDER_UPDATED",
        entityType: "Order",
        entityId: order._id,
        description: `Order ${order.orderNumber} updated.`,
        metadata: { orderId: order._id.toString() },
      });
      await order.populate([
        { path: "customer", select: "name email" },
        { path: "createdBy", select: "name email" },
      ]);
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  const updateStatus = async (req, res, next) => {
    try {
      const order = await findAccessibleOrder(req.params.orderId, req.user);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }
      const previousStatus = order.status;
      order.status = req.validatedBody.status;
      await order.save();
      if (previousStatus !== order.status) {
        await audit({
          actor: req.user.id ?? req.user._id,
          action: "ORDER_STATUS_CHANGED",
          entityType: "Order",
          entityId: order._id,
          description: `Order ${order.orderNumber} status changed.`,
          metadata: {
            orderId: order._id.toString(),
            fromStatus: previousStatus,
            toStatus: order.status,
          },
        });
      }
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  const archive = async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.orderId)) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      const order = await Order.findById(req.params.orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      if (order.deletedAt) {
        return res.status(404).json({ success: false, message: "Deleted orders cannot be archived." });
      }
      const wasArchived = order.isArchived;
      order.isArchived = req.validatedBody.isArchived;
      order.archivedAt = req.validatedBody.isArchived ? new Date() : null;
      await order.save();
      if (wasArchived !== order.isArchived) {
        await audit({
          actor: req.user.id ?? req.user._id,
          action: order.isArchived ? "ORDER_ARCHIVED" : "ORDER_RESTORED",
          entityType: "Order",
          entityId: order._id,
          description: `Order ${order.orderNumber} ${
            order.isArchived ? "archived" : "restored"
          }.`,
          metadata: { orderId: order._id.toString() },
        });
      }
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  const softDelete = async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.orderId)) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      const order = await Order.findOne({
        _id: req.params.orderId,
        deletedAt: null,
      });
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }

      if (req.user.role === "Staff") {
        const creatorId = order.createdBy?.id ?? order.createdBy?._id ?? order.createdBy;
        if (creatorId?.toString() !== (req.user.id ?? req.user._id).toString()) {
          return res.status(403).json({
            success: false,
            message: "Staff users can delete only orders they created.",
          });
        }

        if (Revision) {
          const protectedRevision = await Revision.findOne({
            order: order._id,
            $or: [
              { approvalStatus: "PENDING" },
              { approvalStatus: "APPROVED" },
              { approvalStatus: { $exists: false }, status: { $in: ["Pending", "Approved"] } },
            ],
          }).select("_id");
          if (protectedRevision) {
            return res.status(409).json({
              success: false,
              message: "This order has a pending or approved revision and cannot be deleted.",
            });
          }
        }
      }

      order.deletedAt = new Date();
      order.deletedBy = req.user.id ?? req.user._id;
      await order.save();
      await audit({
        actor: req.user.id ?? req.user._id,
        action: "ORDER_DELETED",
        entityType: "Order",
        entityId: order._id,
        description: `Order ${order.orderNumber} moved to deleted state.`,
        metadata: {
          orderId: order._id.toString(),
          actorRole: req.user.role,
        },
      });
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  const restoreDeleted = async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.orderId)) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      const order = await Order.findOne({
        _id: req.params.orderId,
        deletedAt: { $ne: null },
      });
      if (!order) {
        return res.status(404).json({ success: false, message: "Deleted order not found." });
      }
      order.deletedAt = null;
      order.deletedBy = null;
      await order.save();
      await audit({
        actor: req.user.id ?? req.user._id,
        action: "ORDER_RESTORED",
        entityType: "Order",
        entityId: order._id,
        description: `Deleted order ${order.orderNumber} restored.`,
        metadata: { orderId: order._id.toString(), actorRole: req.user.role },
      });
      return res.status(200).json({ success: true, order });
    } catch (error) {
      return next(error);
    }
  };

  return { list, customers, create, detail, update, updateStatus, archive, softDelete, restoreDeleted };
};
