/**
 * Add Satellite and Roof Installation Categories
 * 
 * Adds new categories and subcategories for satellite reception and roof installation.
 */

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
import Category from "../lib/models/Category.js";
import SubCategory from "../lib/models/SubCategory.js";
import connectDB from "../lib/db/connect.js";

// Safety check: Prevent running against production database
const appRuntime = process.env.APP_RUNTIME;
if (appRuntime === "production") {
  console.error("❌ ERROR: This script cannot run against production database!");
  console.error("   Set APP_RUNTIME to 'preview' or 'development' to use this script.");
  process.exit(1);
}

async function addCategories() {
  await connectDB();
  console.log("✅ Connected to MongoDB\n");

  const categoriesData = [
    {
      name: "Télévision & Réception Satellite",
      subcategories: [
        "Téléviseurs",
        "Récepteurs satellite",
        "Paraboles",
        "Têtes LNB",
        "Supports parabole",
        "Câbles satellite",
        "Accessoires satellite",
      ],
    },
    {
      name: "Installation & Équipement de Toit",
      subcategories: [
        "Installation parabole",
        "Réglage parabole",
        "Support TV mural",
        "Accessoires d'installation",
      ],
    },
  ];

  for (const catData of categoriesData) {
    let category = await Category.findOne({ name: catData.name });
    
    if (!category) {
      category = await Category.create({ name: catData.name });
      console.log(`✅ Created category: ${category.name}`);
    } else {
      console.log(`ℹ️  Category already exists: ${category.name}`);
    }

    for (const subName of catData.subcategories) {
      const existingSub = await SubCategory.findOne({
        category: category._id,
        name: subName,
      });

      if (!existingSub) {
        await SubCategory.create({
          name: subName,
          category: category._id,
        });
        console.log(`  ✅ Created subcategory: ${subName}`);
      } else {
        console.log(`  ℹ️  Subcategory already exists: ${subName}`);
      }
    }
  }

  await mongoose.connection.close();
  console.log("\n✅ Done!");
}

addCategories().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});

