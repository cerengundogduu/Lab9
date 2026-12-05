import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

const BCRYPT_ROUNDS = 12;

function validateAdminEnv() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (typeof mongoUri !== "string" || !mongoUri.trim()) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (typeof adminEmail !== "string" || !adminEmail.trim()) {
    throw new Error("ADMIN_EMAIL environment variable is required");
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (typeof adminPassword !== "string" || adminPassword.length < 8) {
    throw new Error("ADMIN_PASSWORD environment variable is required and must be at least 8 characters");
  }
  if (Buffer.byteLength(adminPassword, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD environment variable must not exceed 72 bytes");
  }

  return {
    mongoUri: mongoUri.trim(),
    adminEmail: adminEmail.trim().toLowerCase(),
    adminPassword,
  };
}

async function runSeedAdmin() {
  const { mongoUri, adminEmail, adminPassword } = validateAdminEnv();
  let connected = false;

  try {
    await mongoose.connect(mongoUri);
    connected = true;

    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.role = "admin";
      await existing.save();
      console.log(`Admin user updated: ${adminEmail}`);
    } else {
      await User.create({
        email: adminEmail,
        passwordHash,
        role: "admin",
      });
      console.log(`Admin user created: ${adminEmail}`);
    }
  } finally {
    if (connected) {
      await mongoose.disconnect();
    }
  }
}

runSeedAdmin().catch((err) => {
  console.error("Admin seed error:", err);
  process.exit(1);
});
