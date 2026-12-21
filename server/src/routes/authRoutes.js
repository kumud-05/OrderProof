import { Router } from "express";
import User from "../models/User.js";
import { createAuthController } from "../controllers/authController.js";
import { authorizeRoles } from "../middleware/authMiddleware.js";
import AuditLog from "../models/AuditLog.js";
import { createAuditService } from "../services/auditService.js";

export const createAuthRouter = (options = {}) => {
  const controller = createAuthController({
    User: options.User ?? User,
    audit: options.audit ?? createAuditService({ AuditLog: options.AuditLog ?? AuditLog }).record,
    secretProvider: options.secretProvider,
    expiresIn: options.expiresIn,
  });
  const router = Router();

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", controller.authenticate, controller.me);
  router.post("/logout", controller.authenticate, controller.logout);
  router.get(
    "/users",
    controller.authenticate,
    authorizeRoles("Admin"),
    controller.listUsers
  );
  router.post(
    "/staff",
    controller.authenticate,
    authorizeRoles("Admin"),
    controller.createStaff
  );

  return router;
};

export default createAuthRouter();
