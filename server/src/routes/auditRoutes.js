import { Router } from "express";
import AuditLog from "../models/AuditLog.js";
import Order from "../models/Order.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { createAuditController } from "../controllers/auditController.js";

export const createAuditRouter = (options = {}) => {
  const router = Router();
  const controller = createAuditController({
    AuditLog: options.AuditLog ?? AuditLog,
    Order: options.Order ?? Order,
  });
  router.use(options.authenticate ?? authenticate);
  router.get("/", controller.list);
  router.use((_req, res) =>
    res.status(404).json({ success: false, message: "Audit history is read-only." })
  );
  return router;
};

export default createAuditRouter();
