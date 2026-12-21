import { Router } from "express";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Revision from "../models/Revision.js";
import { authenticate, authorizeRoles } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validateRequest.js";
import { createOrderController } from "../controllers/orderController.js";
import {
  archiveOrderSchema,
  createOrderSchema,
  statusOrderSchema,
  updateOrderSchema,
} from "../validators/orderSchemas.js";
import { createRevisionRouter } from "./revisionRoutes.js";
import AuditLog from "../models/AuditLog.js";
import { createAuditService } from "../services/auditService.js";
import { createAuditController } from "../controllers/auditController.js";

export const createOrderRouter = (options = {}) => {
  const audit = options.audit ?? createAuditService({
    AuditLog: options.AuditLog ?? AuditLog,
  }).record;
  const controller = createOrderController({
    Order: options.Order ?? Order,
    User: options.User ?? User,
    Revision: options.Revision ?? Revision,
    audit,
  });
  const auditController = createAuditController({
    AuditLog: options.AuditLog ?? AuditLog,
    Order: options.Order ?? Order,
  });
  const authenticateMiddleware =
    options.authenticate ?? authenticate;
  const router = Router();

  router.use(authenticateMiddleware);
  router.use(
    "/:orderId/revisions",
    createRevisionRouter({
      Order: options.Order,
      Revision: options.Revision,
      audit,
      authenticate: options.revisionAuthenticate ?? authenticateMiddleware,
      startSession: options.startSession,
    })
  );
  router.get("/customers", authorizeRoles("Admin", "Staff"), controller.customers);
  router.get("/", controller.list);
  router.get("/:orderId/audit-logs", auditController.orderHistory);
  router.post(
    "/",
    authorizeRoles("Admin", "Staff"),
    validateBody(createOrderSchema),
    controller.create
  );
  router.get("/:orderId", controller.detail);
  router.patch(
    "/:orderId",
    authorizeRoles("Admin", "Staff"),
    validateBody(updateOrderSchema),
    controller.update
  );
  router.patch(
    "/:orderId/status",
    authorizeRoles("Admin", "Staff"),
    validateBody(statusOrderSchema),
    controller.updateStatus
  );
  router.patch(
    "/:orderId/archive",
    authorizeRoles("Admin"),
    validateBody(archiveOrderSchema),
    controller.archive
  );
  router.delete(
    "/:orderId",
    authorizeRoles("Admin", "Staff"),
    controller.softDelete
  );
  router.patch(
    "/:orderId/restore",
    authorizeRoles("Admin"),
    controller.restoreDeleted
  );

  return router;
};

export default createOrderRouter();
