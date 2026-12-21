import { Router } from "express";
import Order from "../models/Order.js";
import Revision from "../models/Revision.js";
import { authenticate, authorizeRoles } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validateRequest.js";
import { createApprovalController } from "../controllers/approvalController.js";
import { rejectRevisionSchema } from "../validators/approvalSchemas.js";
import AuditLog from "../models/AuditLog.js";
import { createAuditService } from "../services/auditService.js";

export const createApprovalRouter = (options = {}) => {
  const controller = createApprovalController({
    Order: options.Order ?? Order,
    Revision: options.Revision ?? Revision,
    audit: options.audit ?? createAuditService({
      AuditLog: options.AuditLog ?? AuditLog,
    }).record,
    startSession: options.startSession,
    now: options.now,
  });
  const router = Router();
  router.use(options.authenticate ?? authenticate, authorizeRoles("Customer"));
  router.get("/pending", controller.pending);
  router.get("/:revisionId", controller.detail);
  router.patch("/:revisionId/approve", controller.approve);
  router.patch(
    "/:revisionId/reject",
    validateBody(rejectRevisionSchema),
    controller.reject
  );
  return router;
};

export default createApprovalRouter();
