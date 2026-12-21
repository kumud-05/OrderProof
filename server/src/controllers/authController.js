import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createAuthenticate } from "../middleware/authMiddleware.js";
import {
  createStaffSchema,
  loginSchema,
  registerSchema,
} from "../validators/authSchemas.js";
import { getJwtSecret } from "../utils/jwt.js";

const publicUser = (user) => ({
  id: user.id ?? user._id?.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const issueToken = (user, secret, expiresIn) =>
  jwt.sign({ sub: user.id ?? user._id.toString() }, secret, { expiresIn });

const validationError = (res, result) =>
  res.status(400).json({
    success: false,
    message: "Please check the submitted information.",
    errors: result.error.issues.map(({ path, message }) => ({
      field: path.join("."),
      message,
    })),
  });

const duplicateEmail = (error) =>
  error?.code === 11000 ||
  error?.name === "MongoServerError" && error?.keyPattern?.email;

export const createAuthController = ({
  User,
  audit = async () => {},
  secretProvider = getJwtSecret,
  expiresIn = process.env.JWT_EXPIRES_IN || "1h",
}) => {
  const createAccount = (role) => async (req, res, next) => {
    const schema = role === "Staff" ? createStaffSchema : registerSchema;
    const result = schema.safeParse(req.body);
    if (!result.success) return validationError(res, result);

    const { name, email, password } = result.data;

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email, passwordHash, role });
      await audit({
        actor: role === "Staff" ? req.user.id ?? req.user._id : user._id ?? user.id,
        action: role === "Customer" ? "USER_REGISTERED" : "USER_ROLE_ASSIGNED",
        entityType: "User",
        entityId: user._id ?? user.id,
        description:
          role === "Customer"
            ? "Customer account registered."
            : "Staff role assigned to a new account.",
        metadata: role === "Staff" ? { role } : {},
      });
      const token = issueToken(user, secretProvider(), expiresIn);

      return res.status(201).json({
        success: true,
        token,
        user: publicUser(user),
      });
    } catch (error) {
      if (duplicateEmail(error)) {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      return next(error);
    }
  };

  const login = async (req, res, next) => {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) return validationError(res, result);

    try {
      const user = await User.findOne({ email: result.data.email }).select(
        "+passwordHash"
      );
      if (
        !user ||
        !(await bcrypt.compare(result.data.password, user.passwordHash))
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      await audit({
        actor: user._id ?? user.id,
        action: "USER_LOGIN",
        entityType: "User",
        entityId: user._id ?? user.id,
        description: "User signed in.",
      });
      return res.status(200).json({
        success: true,
        token: issueToken(user, secretProvider(), expiresIn),
        user: publicUser(user),
      });
    } catch (error) {
      return next(error);
    }
  };

  const me = (req, res) =>
    res.status(200).json({ success: true, user: publicUser(req.user) });

  const listUsers = async (_req, res, next) => {
    try {
      const users = await User.find({})
        .select("name email role createdAt updatedAt")
        .sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        users: users.map(publicUser),
      });
    } catch (error) {
      return next(error);
    }
  };

  const logout = async (req, res, next) => {
    try {
      const id = req.user.id ?? req.user._id;
      await audit({
        actor: id,
        action: "USER_LOGOUT",
        entityType: "User",
        entityId: id,
        description: "User signed out.",
      });
      return res.status(200).json({
        success: true,
        message: "Logout recorded. The current token remains valid until it expires.",
      });
    } catch (error) {
      return next(error);
    }
  };

  return {
    register: createAccount("Customer"),
    createStaff: createAccount("Staff"),
    login,
    me,
    listUsers,
    logout,
    authenticate: createAuthenticate({
      UserModel: User,
      secretProvider,
    }),
  };
};
