import mongoose from "mongoose";

export const AUDIT_ACTIONS = [
  "USER_REGISTERED",
  "USER_LOGIN",
  "USER_LOGOUT",
  "USER_ROLE_ASSIGNED",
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

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ["User", "Order", "Revision"],
      required: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 240,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: { createdAt: "timestamp", updatedAt: false } }
);

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ "metadata.orderId": 1, timestamp: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
