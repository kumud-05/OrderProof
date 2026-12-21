import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import { getJwtSecret } from "../utils/jwt.js";

const createInitialAdmin = async () => {
  getJwtSecret();

  const { MONGO_URI, INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD } =
    process.env;

  if (!MONGO_URI) throw new Error("MONGO_URI must be set.");
  if (!INITIAL_ADMIN_NAME || !INITIAL_ADMIN_EMAIL || !INITIAL_ADMIN_PASSWORD) {
    throw new Error(
      "INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD must be set."
    );
  }
  if (INITIAL_ADMIN_PASSWORD.length < 12) {
    throw new Error("The initial Admin password must be at least 12 characters.");
  }

  await mongoose.connect(MONGO_URI);
  try {
    if (await User.exists({ role: "Admin" })) {
      throw new Error("An Admin already exists; initial Admin setup is one-time.");
    }

    const admin = await User.create({
      name: INITIAL_ADMIN_NAME,
      email: INITIAL_ADMIN_EMAIL.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(INITIAL_ADMIN_PASSWORD, 12),
      role: "Admin",
    });
    await AuditLog.create({
      actor: admin._id,
      action: "USER_ROLE_ASSIGNED",
      entityType: "User",
      entityId: admin._id,
      description: "Admin role assigned during initial setup.",
      metadata: { role: "Admin" },
    });

    console.log("Initial Admin account created.");
  } finally {
    await mongoose.disconnect();
  }
};

createInitialAdmin().catch((error) => {
  console.error("Initial Admin setup failed:", error.message);
  process.exitCode = 1;
});
