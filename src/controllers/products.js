import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import { productSchema, parse } from "../services/validate.js";
import { resolveCategory } from "../services/categoryResolver.js";
import { AppError, asyncHandler } from "../middleware/error.js";

const fields =
  "name slug price originalPrice shortDescription images primaryImageIndex inStock bestSeller newArrival category createdAt updatedAt salesCount";

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError("Invalid product ID", 400, "INVALID_PRODUCT_ID");
  }
  return id;
}

function positiveInteger(value, fallback, max) {
  if (value === undefined) return fallback;
  const n = Number(value);

  if (!Number.isSafeInteger(n) || n < 1 || n > max) {
    throw new AppError(
      `Value must be an integer between 1 and ${max}`,
      400,
      "INVALID_PAGINATION",
    );
  }
  return n;
}

function getPrice(value, name) {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`Invalid ${name}`, 400, "INVALID_PRICE");
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new AppError(`Invalid ${name}`, 400, "INVALID_PRICE");
  }
  return amount;
}

export const listProducts = asyncHandler(async (req, res) => {
  const page = positiveInteger(req.query.page, 1, 100000);
  const limit = positiveInteger(req.query.limit, 12, 48);
  const filter = {};

  if (req.query.q !== undefined) {
    if (typeof req.query.q !== "string") {
      throw new AppError("Invalid search query");
    }

    const q = req.query.q
      .slice(0, 100)
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim();

    if (q) {
      filter.name = { $regex: q, $options: "i" };
    }
  }

  if (req.query.category) {
    const categoryId = await resolveCategory(req.query.category);
    filter.category = categoryId;
  }

  for (const key of ["bestSeller", "newArrival", "inStock"]) {
    if (req.query[key] !== undefined) {
      if (!["true", "false"].includes(req.query[key])) {
        throw new AppError(`Invalid ${key} filter`, 400, "INVALID_FILTER");
      }
      filter[key] = req.query[key] === "true";
    }
  }

  const minPrice = getPrice(req.query.minPrice, "minimum price");
  const maxPrice = getPrice(req.query.maxPrice, "maximum price");

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError(
      "Minimum price cannot exceed maximum price",
      400,
      "INVALID_PRICE_RANGE",
    );
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    best_selling: { salesCount: -1, createdAt: -1 },
  };

  const sort = sorts[req.query.sort] || sorts.newest;

  try {
    const rawProducts = await Product.collection
      .find({}, { projection: { name: 1, category: 1 } })
      .toArray();

    console.log(
      rawProducts.map((p) => ({
        product: p.name,
        category: p.category,
        type: p.category?.constructor?.name,
      })),
    );

    const [items, total] = await Promise.all([
      Product.find(filter)
        .select(fields)
        .populate("category", "name slug")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    return res.json({
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.log(err, "errerrerrerrerrerrerr");
  }

  // console.log(items, total, "filterfilterfilterfilterfilterfilter");

  // res.json({
  //   items,
  //   total,
  //   page,
  //   pages: Math.ceil(total / limit),
  // });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    slug: req.params.slug,
  })
    .populate("category", "name slug")
    .lean();

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  res.json(product);
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = parse(productSchema, req.body);

  data.category = await resolveCategory(data.category);

  const product = await Product.create(data);

  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req, res) => {
  validateId(req.params.id);

  const data = parse(productSchema, req.body);

  data.category = await resolveCategory(data.category);

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: data },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  res.json(product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  validateId(req.params.id);

  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  res.status(204).end();
});
