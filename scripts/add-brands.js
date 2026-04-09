import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

import mongoose from "mongoose";
import Brand from "../lib/models/Brand.js";
import connectDB from "../lib/db/connect.js";

// Safety check: Prevent running against production database
const appRuntime = process.env.APP_RUNTIME;
if (appRuntime === "production") {
  console.error("❌ ERROR: This script cannot run against production database!");
  console.error("   Set APP_RUNTIME to 'preview' or 'development' to use this script.");
  process.exit(1);
}

async function addBrands() {
  await connectDB();
  console.log("✅ Connected to MongoDB\n");

  const brands = [
    "Samsung",
    "LG",
    "Whirlpool",
    "Bosch",
    "Siemens",
    "Beko",
    "Indesit",
    "Candy",
    "Haier",
    "Hisense",
    "Sharp",
    "Brandt",
    "Ariston",
    "Zanussi",
    "Continental",
    "Ocean",
    "Tornado",
    "Sony",
    "TCL",
    "Panasonic",
    "Philips",
    "Xiaomi",
    "Gree",
    "General",
    "Midea",
    "Daikin",
    "Moulinex",
    "Kenwood",
    "Black+Decker",
    "Ufesa",
    "Taurus",
    "Sokany",
    "Silver Crest",
    "Starsat",
    "Geant",
    "Tiger",
    "Vision",
    "SenSat",
    "MediaStar",
    "ICONE",
    "EchoStar",
  ];

  let brandsCreated = 0;
  let brandsSkipped = 0;

  for (const brandName of brands) {
    const existingBrand = await Brand.findOne({ name: brandName });

    if (!existingBrand) {
      await Brand.create({ name: brandName });
      console.log(`✅ Created brand: ${brandName}`);
      brandsCreated++;
    } else {
      console.log(`ℹ️  Brand already exists: ${brandName}`);
      brandsSkipped++;
    }
  }

  console.log("\n📊 Summary:");
  console.log(`  Brands: ${brandsCreated} created, ${brandsSkipped} already existed`);

  await mongoose.connection.close();
  console.log("\n✅ Done!");
}

addBrands().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});

