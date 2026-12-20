import { Router } from "express";
import Order from "../models/Order.js";
import User from "../models/User.js";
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

export const createOrderRouter = (options = {}) => {
  const controller = createOrderController({
    Order: options.Order ?? Order,
    User: options.User ?? User,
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
      authenticate: options.revisionAuthenticate ?? authenticateMiddleware,
      startSession: options.startSession,
    })
  );
  router.get("/customers", authorizeRoles("Admin", "Staff"), controller.customers);
  router.get("/", controller.list);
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

  return router;
};

export default createOrderRouter();
