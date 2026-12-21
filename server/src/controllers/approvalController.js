import mongoose from "mongoose";
import { isDeepStrictEqual } from "node:util";

const publicRevision = (revision) => revision;

const validationError = (res, result) =>
  res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
    errors: result.error.issues.map(({ path, message }) => ({
      field: path.join("."),
      message,
    })),
  });

export const createApprovalController = ({
  Order,
  Revision,
  audit = async () => {},
  startSession = () => mongoose.startSession(),
  now = () => new Date(),
}) => {
  const pending = async (req, res, next) => {
    try {
      const orders = await Order.find({
        customer: req.user.id ?? req.user._id,
        isArchived: false,
        deletedAt: null,
      }).select("_id orderNumber title");
      const orderIds = orders.map((order) => order._id);
      const revisions = await Revision.find({
        order: { $in: orderIds },
        $or: [
          { approvalStatus: "PENDING" },
          { approvalStatus: { $exists: false }, status: "Pending" },
        ],
      })
        .populate("order", "orderNumber title")
        .populate("createdBy", "name email")
        .populate("reviewedBy", "name email")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        revisions: revisions.map(publicRevision),
      });
    } catch (error) {
      return next(error);
    }
  };

  const detail = async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.revisionId)) {
      return res.status(404).json({ success: false, message: "Revision not found." });
    }
    try {
      const orders = await Order.find({
        customer: req.user.id ?? req.user._id,
        isArchived: false,
        deletedAt: null,
      }).select("_id");
      const orderIds = orders.map((order) => order._id);
      const revision = await Revision.findOne({
        _id: req.params.revisionId,
        order: { $in: orderIds },
      })
        .populate("order", "orderNumber title specifications")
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

  const decide = (decision) => async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.revisionId)) {
      return res.status(404).json({ success: false, message: "Revision not found." });
    }
    const reason = decision === "REJECTED" ? req.validatedBody.rejectionReason : null;
    const session = await startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        const orderLookup = await Revision.findById(req.params.revisionId)
          .select("order")
          .session(session);
        if (!orderLookup) {
          const error = new Error("Revision not found.");
          error.statusCode = 404;
          throw error;
        }

        const order = await Order.findOne({
          _id: orderLookup.order,
          customer: req.user.id ?? req.user._id,
          isArchived: false,
          deletedAt: null,
        }).session(session);
        if (!order) {
          const error = new Error("Revision not found.");
          error.statusCode = 404;
          throw error;
        }

        const revision = await Revision.findOne({
          _id: req.params.revisionId,
          order: order._id,
          $or: [
            { approvalStatus: "PENDING" },
            { approvalStatus: { $exists: false }, status: "Pending" },
          ],
        })
          .select("+previousSpecifications +newSpecifications")
          .session(session);
        if (!revision) {
          const error = new Error("This revision has already been decided.");
          error.statusCode = 409;
          throw error;
        }

        if (
          decision === "APPROVED" &&
          !isDeepStrictEqual(
            order.specifications ?? {},
            revision.previousSpecifications ?? {}
          )
        ) {
          const error = new Error(
            "The order specifications have changed since this proposal. Ask the business to submit a new revision."
          );
          error.statusCode = 409;
          error.staleRevision = true;
          throw error;
        }

        const reviewedAt = now();
        const update = {
          $set: {
            approvalStatus: decision,
            status: decision === "APPROVED" ? "Approved" : "Rejected",
            reviewedBy: req.user.id ?? req.user._id,
            reviewedAt,
            rejectionReason: reason,
          },
        };
        const decidedRevision = await Revision.findOneAndUpdate(
          {
            _id: revision._id,
            order: order._id,
            $or: [
              { approvalStatus: "PENDING" },
              { approvalStatus: { $exists: false }, status: "Pending" },
            ],
          },
          update,
          { new: true, runValidators: true, session }
        );
        if (!decidedRevision) {
          const error = new Error("This revision has already been decided.");
          error.statusCode = 409;
          throw error;
        }

        if (decision === "APPROVED") {
          order.specifications = revision.newSpecifications;
          order.markModified("specifications");
          await order.save({ session });
        }
        await audit({
          actor: req.user.id ?? req.user._id,
          action:
            decision === "APPROVED" ? "REVISION_APPROVED" : "REVISION_REJECTED",
          entityType: "Revision",
          entityId: revision._id,
          description: `Revision v${revision.versionNumber} ${
            decision === "APPROVED" ? "approved" : "rejected"
          } by the customer.`,
          metadata: {
            orderId: order._id.toString(),
            revisionVersion: revision.versionNumber,
          },
          session,
        });
        result = decidedRevision;
      });

      return res.status(200).json({
        success: true,
        message:
          decision === "APPROVED"
            ? "Revision approved and order specifications updated."
            : "Revision rejected. Order specifications were not changed.",
        revision: result,
      });
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message,
          staleRevision: Boolean(error.staleRevision),
        });
      }
      if (error?.code === 112 || error?.codeName === "WriteConflict") {
        return res.status(409).json({
          success: false,
          message: "Another decision was made at the same time. Refresh and try again.",
        });
      }
      return next(error);
    } finally {
      await session.endSession();
    }
  };

  return {
    pending,
    detail,
    approve: decide("APPROVED"),
    reject: decide("REJECTED"),
  };
};
