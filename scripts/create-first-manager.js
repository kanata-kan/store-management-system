/**
 * Create First Manager Script (SAFE VERSION)
 *
 * ⚠️ WARNING:
 * This script creates the first manager account.
 * It is FORBIDDEN to run against prod_db.
 *
 * Allowed target:
 * - test_db ONLY
 */

// ================== ENV LOADING ==================
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.error("⚠️ Error loading .env file:", result.error.message);
    process.exit(1);
  }
}

// ================== IMPORTS ==================
import mongoose from "mongoose";
import User from "../lib/models/User.js";
import connectDB from "../lib/db/connect.js";

// ================== SAFETY CHECKS ==================

// Required env vars
const requiredEnvVars = [
  "MONGODB_URI",
  "APP_RUNTIME",
  "FIRST_MANAGER_NAME",
  "FIRST_MANAGER_EMAIL",
  "FIRST_MANAGER_PASSWORD",
];

const missingVars = requiredEnvVars.filter((v) => !process.env[v]);
if (missingVars.length > 0) {
  console.error("❌ Missing required environment variables:");
  missingVars.forEach((v) => console.error(` - ${v}`));
  process.exit(1);
}

// Hard stop: never allow via APP_RUNTIME
if (process.env.APP_RUNTIME === "production") {
  console.error(
    "❌ Refusing to run create-first-manager with APP_RUNTIME=production"
  );
  process.exit(1);
}

// Explicit confirmation
if (process.env.CONFIRM_CREATE_FIRST_MANAGER !== "YES_I_KNOW_WHAT_I_AM_DOING") {
  console.error(
    "❌ Confirmation required: CONFIRM_CREATE_FIRST_MANAGER=YES_I_KNOW_WHAT_I_AM_DOING"
  );
  process.exit(1);
}

// Password validation
if (process.env.FIRST_MANAGER_PASSWORD.length < 6) {
  console.error("❌ Password must be at least 6 characters long.");
  process.exit(1);
}

// Email validation
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(process.env.FIRST_MANAGER_EMAIL)) {
  console.error("❌ Invalid email format.");
  process.exit(1);
}

// ================== MAIN ==================
async function createFirstManager() {
  console.log("🔐 Creating First Manager Account\n");

  try {
    // Connect DB
    await connectDB();

    const dbName = mongoose.connection?.db?.databaseName;
    if (!dbName) {
      throw new Error("Cannot resolve database name after connection");
    }

    // 🔒 ABSOLUTE DB LOCK
    if (dbName !== "test_db") {
      console.error(`❌ Refusing to create manager in database: ${dbName}`);
      console.error("   This script is allowed ONLY for test_db.");
      process.exit(1);
    }

    console.log(`🟢 Safe target confirmed: ${dbName}`);
    console.log("✅ Connected to MongoDB\n");

    // Check existing manager
    const existingManager = await User.findOne({ role: "manager" });
    if (existingManager) {
      console.error("❌ A manager already exists:");
      console.error(`   ${existingManager.name} (${existingManager.email})`);
      process.exit(1);
    }

    // Check email collision
    const existingUser = await User.findOne({
      email: process.env.FIRST_MANAGER_EMAIL.toLowerCase().trim(),
    });

    if (existingUser) {
      console.error("❌ A user with this email already exists:");
      console.error(
        `   ${existingUser.name} (${existingUser.email}) - Role: ${existingUser.role}`
      );
      process.exit(1);
    }

    // Create manager
    console.log("📝 Creating manager account...");
    console.log(`   Name: ${process.env.FIRST_MANAGER_NAME}`);
    console.log(`   Email: ${process.env.FIRST_MANAGER_EMAIL}`);

    const manager = new User({
      name: process.env.FIRST_MANAGER_NAME.trim(),
      email: process.env.FIRST_MANAGER_EMAIL.toLowerCase().trim(),
      passwordHash: process.env.FIRST_MANAGER_PASSWORD,
      role: "manager",
    });

    await manager.save();

    console.log("\n✅ Manager account created successfully!");
    console.log(`   ID: ${manager._id}`);
    console.log(`   Name: ${manager.name}`);
    console.log(`   Email: ${manager.email}`);
    console.log(`   Role: ${manager.role}`);

    await mongoose.connection.close();
    console.log("\n✅ Database connection closed.");
    process.exit(0);
  } catch (err) {
    console.error("\n❌ Error creating manager:");
    console.error(err.message);

    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }

    process.exit(1);
  }
}

createFirstManager();
