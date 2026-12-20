import { Router } from "express";
import User from "../models/User.js";
import { createAuthController } from "../controllers/authController.js";
import { authorizeRoles } from "../middleware/authMiddleware.js";

export const createAuthRouter = (options = {}) => {
  const controller = createAuthController({
    User: options.User ?? User,
    secretProvider: options.secretProvider,
    expiresIn: options.expiresIn,
  });
  const router = Router();

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", controller.authenticate, controller.me);
  router.post(
    "/staff",
    controller.authenticate,
    authorizeRoles("Admin"),
    controller.createStaff
  );

  return router;
};

export default createAuthRouter();
