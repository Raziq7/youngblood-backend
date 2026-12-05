import "dotenv/config";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

async function fixCategories() {
  await mongoose.connect(process.env.MONGODB_URI);

  const category = await Category.findOne({ slug: "oversized" });

  if (!category) {
    throw new Error("Oversized category not found");
  }

  await Product.collection.updateMany(
    {
      name: { $exists: false },
      title: { $type: "string" },
    },
    [
      {
        $set: {
          name: "$title",
        },
      },
    ],
  );

  console.log(`Updated ${result.modifiedCount} products`);
}

fixCategories()
  .catch(console.error)
  .finally(() => mongoose.disconnect());
