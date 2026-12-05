import mongoose from "mongoose";
import Category from "../models/Category.js";
import { AppError } from "../middleware/error.js";

export async function resolveCategory(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(
      "Please select a category",
      400,
      "CATEGORY_REQUIRED"
    );
  }

  const input = value.trim();

  let category;

  if (mongoose.isObjectIdOrHexString(input)) {
    category = await Category.findById(input).lean();
  } else {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input)) {
      throw new AppError(
        "Invalid category ID or slug",
        400,
        "INVALID_CATEGORY"
      );
    }

    category = await Category.findOne({
      slug: input,
    }).lean();
  }

  if (!category) {
    throw new AppError(
      "Selected category does not exist",
      400,
      "CATEGORY_NOT_FOUND"
    );
  }

  return category._id;
}