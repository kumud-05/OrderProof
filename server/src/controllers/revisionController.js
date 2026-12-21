import mongoose from "mongoose";
import { isDeepStrictEqual } from "node:util";
import { listRevisionSchema } from "../validators/revisionSchemas.js";

const actorId = (user) => user.id ?? user._id;

const accessQuery = (orderId, user) => {
  const query = { _id: orderId, isArchived: false, deletedAt: null };
  if (user.role === "Customer") query.customer = actorId(user);
  if (user.role === "Staff") query.createdBy = actorId(user);
  return query;
};

const changedFields = (previousSpecifications, newSpecifications) => {
  const keys = new Set([
    ...Object.keys(previousSpecifications ?? {}),
    ...Object.keys(newSpecifications ?? {}),
  ]);
  return [...keys]
    .filter(
      (key) =>
        !isDeepStrictEqual(
          previousSpecifications?.[key],
          newSpecifications?.[key]
        )
    )
    .map((key) => ({
      field: key,
      previousValue: previousSpecifications?.[key] ?? null,
      newValue: newSpecifications?.[key] ?? null,
    }));
};

const validationError = (res, result) =>
  res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
    errors: result.error.issues.map(({ path, message }) => ({
      field: path.join("."),
      message,
    })),
  });

export const createRevisionController = ({
  Order,
  Revision,
  audit = async () => {},
  startSession = () => mongoose.startSession(),
}) => {
  const list = async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const parsed = listRevisionSchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed);
    const query = accessQuery(req.params.orderId, req.user);

    try {
      const order = await Order.findOne(query).select("_id");
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }

      const { page, limit } = parsed.data;
      const revisionQuery = { order: order._id };
      const [revisions, total] = await Promise.all([
        Revision.find(revisionQuery)
          .populate("createdBy", "name email")
          .populate("reviewedBy", "name email")
          .sort({ versionNumber: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Revision.countDocuments(revisionQuery),
      ]);

      return res.status(200).json({
        success: true,
        revisions,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (error) {
      return next(error);
    }
  };

  const create = async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const session = await startSession();
    let createdRevision;
    try {
      await session.withTransaction(async () => {
        const order = await Order.findOne(accessQuery(req.params.orderId, req.user))
          .select("+revisionVersionCounter specifications")
          .session(session);

        if (!order) {
          const error = new Error("Order not found.");
          error.statusCode = 404;
          throw error;
        }

        const updatedOrder = await Order.findOneAndUpdate(
          accessQuery(req.params.orderId, req.user),
          { $inc: { revisionVersionCounter: 1 } },
          { new: true, session, projection: { revisionVersionCounter: 1 } }
        );
        if (!updatedOrder) {
          const error = new Error("Order not found.");
          error.statusCode = 404;
          throw error;
        }

        const [revision] = await Revision.create(
          [
            {
              order: order._id,
              versionNumber: updatedOrder.revisionVersionCounter,
              previousSpecifications: order.specifications ?? {},
              newSpecifications: req.validatedBody.newSpecifications,
              changeSummary: req.validatedBody.changeSummary,
              createdBy: actorId(req.user),
              status: "Pending",
            },
          ],
          { session }
        );
        createdRevision = revision;
        await audit({
          actor: actorId(req.user),
          action: "REVISION_CREATED",
          entityType: "Revision",
          entityId: revision._id,
          description: `Revision v${revision.versionNumber} proposed.`,
          metadata: {
            orderId: order._id.toString(),
            revisionVersion: revision.versionNumber,
          },
          session,
        });
      });

      return res.status(201).json({
        success: true,
        revision: createdRevision,
      });
    } catch (error) {
      if (error.statusCode === 404) {
        return res.status(404).json({ success: false, message: error.message });
      }
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "A revision version conflict occurred. Please try again.",
        });
      }
      return next(error);
    } finally {
      await session.endSession();
    }
  };

  const detail = async (req, res, next) => {
    if (
      !mongoose.isValidObjectId(req.params.orderId) ||
      !mongoose.isValidObjectId(req.params.revisionId)
    ) {
      return res.status(404).json({ success: false, message: "Revision not found." });
    }

    try {
      const order = await Order.findOne(accessQuery(req.params.orderId, req.user))
        .select("_id");
      if (!order) {
        return res.status(404).json({ success: false, message: "Revision not found." });
      }

      const revision = await Revision.findOne({
        _id: req.params.revisionId,
        order: order._id,
      })
        .populate("createdBy", "name email")
        .populate("reviewedBy", "name email");
      if (!revision) {
        return res.status(404).json({ success: false, message: "Revision not found." });
      }
      return res.status(200).json({ success: true, revision });
    } catch (error) {
      return next(error);
    }
  };

  const compare = async (req, res, next) => {
    if (
      !mongoose.isValidObjectId(req.params.orderId) ||
      !mongoose.isValidObjectId(req.params.revisionId)
    ) {
      return res.status(404).json({ success: false, message: "Revision not found." });
    }

    try {
      const order = await Order.findOne(accessQuery(req.params.orderId, req.user))
        .select("_id");
      if (!order) {
        return res.status(404).json({ success: false, message: "Revision not found." });
      }

      const revision = await Revision.findOne({
        _id: req.params.revisionId,
        order: order._id,
      })
        .populate("createdBy", "name email")
        .populate("reviewedBy", "name email");
      if (!revision) {
        return res.status(404).json({ success: false, message: "Revision not found." });
      }

      return res.status(200).json({
        success: true,
        revision,
        changedFields: changedFields(
          revision.previousSpecifications,
          revision.newSpecifications
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  return { list, create, detail, compare };
};
