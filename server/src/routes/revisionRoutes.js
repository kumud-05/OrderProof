import { Router } from "express";
import Order from "../models/Order.js";
import Revision from "../models/Revision.js";
import { authenticate, authorizeRoles } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validateRequest.js";
import { createRevisionController } from "../controllers/revisionController.js";
import { createRevisionSchema } from "../validators/revisionSchemas.js";

export const createRevisionRouter = (options = {}) => {
  const controller = createRevisionController({
    Order: options.Order ?? Order,
    Revision: options.Revision ?? Revision,
    audit: options.audit,
    startSession: options.startSession,
  });
  const router = Router({ mergeParams: true });
  router.use(options.authenticate ?? authenticate);
  router.get("/", controller.list);
  router.post(
    "/",
    authorizeRoles("Admin", "Staff"),
    validateBody(createRevisionSchema),
    controller.create
  );
  router.get("/:revisionId/compare", controller.compare);
  router.get("/:revisionId", controller.detail);
  return router;
};

export default createRevisionRouter();
