import { z } from "zod";
import { AUDIT_ACTIONS } from "../models/AuditLog.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Enter a valid ID.");

export const auditFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  actor: objectId.optional(),
  action: z.enum(AUDIT_ACTIONS).optional(),
  entityType: z.enum(["User", "Order", "Revision"]).optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
});
