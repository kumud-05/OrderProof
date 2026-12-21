import { AUDIT_ACTIONS } from "../models/AuditLog.js";

const allowedMetadataKeys = new Set([
  "orderId",
  "revisionVersion",
  "fromStatus",
  "toStatus",
  "role",
  "actorRole",
  "revisionId",
]);

export const createAuditService = ({ AuditLog }) => ({
  async record({
    actor,
    action,
    entityType,
    entityId,
    description,
    metadata = {},
    session,
  }) {
    if (!AUDIT_ACTIONS.includes(action)) {
      throw new Error("Unsupported audit action.");
    }

    const safeMetadata = Object.fromEntries(
      Object.entries(metadata).filter(
        ([key, value]) =>
          allowedMetadataKeys.has(key) &&
          (typeof value === "string" ||
            typeof value === "number" ||
            value instanceof Date)
      )
    );
    const input = {
      actor,
      action,
      entityType,
      entityId,
      description: description.slice(0, 240),
      metadata: safeMetadata,
    };

    if (session) {
      const [entry] = await AuditLog.create([input], { session });
      return entry;
    }
    return AuditLog.create(input);
  },
});
