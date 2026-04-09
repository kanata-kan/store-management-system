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
      name: "Gros Électroménager",
      subcategories: [
        "Réfrigérateurs",
        "Congélateurs",
        "Machines à laver",
        "Sèche-linge",
        "Lave-vaisselle",
        "Cuisinières",
        "Fours encastrables",
        "Plaques de cuisson",
      ],
    },
    {
      name: "Petit Électroménager – Cuisine",
      subcategories: [
        "Mixeurs",
        "Blenders",
        "Robots de cuisine",
        "Hachoirs",
        "Presse-agrumes",
        "Friteuses",
        "Friteuses sans huile (Air Fryer)",
        "Grills électriques",
        "Cafetières",
        "Bouilloires",
      ],
    },
    {
      name: "Cuisson & Chauffage",
      subcategories: [
        "Micro-ondes",
        "Fours électriques",
        "Plaques électriques",
        "Barbecues électriques",
        "Réchauds",
      ],
    },
    {
      name: "Climatisation & Ventilation",
      subcategories: [
        "Ventilateurs",
        "Climatiseurs",
        "Chauffages électriques",
        "Rafraîchisseurs d'air",
      ],
    },
    {
      name: "Entretien & Nettoyage",
      subcategories: [
        "Aspirateurs",
        "Aspirateurs balais",
        "Nettoyeurs vapeur",
        "Machines de nettoyage",
      ],
    },
    {
      name: "Télévision & Multimédia",
      subcategories: [
        "Téléviseurs",
        "Supports TV",
        "Récepteurs TV",
      ],
    },
    {
      name: "Parabole & Réception Satellite",
      subcategories: [
        "Paraboles",
        "Têtes LNB",
        "Récepteurs satellite",
        "Accessoires parabole",
        "Installation satellite",
      ],
    },
    {
      name: "Articles Divers (Vente Rapide)",
      subcategories: [
        "Articles divers",
      ],
    },
    {
      name: "Services",
      subcategories: [
        "Livraison",
        "Installation",
        "Extension de garantie",
      ],
    },
  ];

  let categoriesCreated = 0;
  let categoriesSkipped = 0;
  let subcategoriesCreated = 0;
  let subcategoriesSkipped = 0;

  for (const catData of categoriesData) {
    let category = await Category.findOne({ name: catData.name });
    
    if (!category) {
      category = await Category.create({ name: catData.name });
      console.log(`✅ Created category: ${category.name}`);
      categoriesCreated++;
    } else {
      console.log(`ℹ️  Category already exists: ${category.name}`);
      categoriesSkipped++;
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
        subcategoriesCreated++;
      } else {
        console.log(`  ℹ️  Subcategory already exists: ${subName}`);
        subcategoriesSkipped++;
      }
    }
  }

  console.log("\n📊 Summary:");
  console.log(`  Categories: ${categoriesCreated} created, ${categoriesSkipped} already existed`);
  console.log(`  Subcategories: ${subcategoriesCreated} created, ${subcategoriesSkipped} already existed`);

  await mongoose.connection.close();
  console.log("\n✅ Done!");
}

addCategories().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});

