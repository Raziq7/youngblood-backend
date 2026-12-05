import { Router } from "express";
import rateLimit from "express-rate-limit";
import { wrap } from "../middleware/error.js";
import {
  requireAuth,
  requireAdmin,
  requireEditor,
  requireSameOrigin,
} from "../middleware/auth.js";
import * as products from "../controllers/products.js";
import * as cats from "../controllers/categories.js";
import * as auth from "../controllers/auth.js";
import * as media from "../controllers/media.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
const r = Router();
const write = [requireSameOrigin, requireAuth, requireEditor];
r.get("/health", (req, res) => res.json({ ok: true }));
r.get("/settings", (req, res) =>
  res.json({ whatsappNumber: process.env.WHATSAPP_NUMBER || "" }),
);

r.post(
  "/auth/register",
  requireSameOrigin,
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
  wrap(auth.register),
);

r.post(
  "/auth/login",
  requireSameOrigin,
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
  wrap(auth.login),
);
r.get("/auth/me", requireAuth, auth.me);
r.post("/auth/logout", requireSameOrigin, requireAuth, wrap(auth.logout));
r.get("/products", wrap(products.listProducts));
r.get("/products/:slug", wrap(products.getProduct));
r.post("/products", ...write, wrap(products.createProduct));
r.put("/products/:id", ...write, wrap(products.updateProduct));
r.delete("/products/:id", ...write, wrap(products.deleteProduct));
r.get(
  "/admin/products/:id",
  requireAuth,
  wrap(async (req, res) => {
    const item = await Product.findById(req.params.id).populate(
      "category",
      "name slug",
    );
    if (!item) return res.status(404).json({ error: "Product not found" });
    res.json(item);
  }),
);
r.get("/categories", wrap(cats.listCategories));
r.post("/categories", ...write, wrap(cats.addCategory));
r.put("/categories/:id", ...write, wrap(cats.editCategory));
r.delete("/categories/:id", ...write, wrap(cats.removeCategory));
r.post(
  "/media",
  ...write,
  media.upload.array("images", 12),
  wrap(media.uploadImages),
);
r.delete("/media", ...write, wrap(media.deleteImage));
r.get(
  "/admin/stats",
  requireAuth,
  wrap(async (req, res) => {
    const [totalProducts, totalCategories, bestSellers, newArrivals, recent] =
      await Promise.all([
        Product.countDocuments(),
        Category.countDocuments(),
        Product.countDocuments({ bestSeller: true }),
        Product.countDocuments({ newArrival: true }),
        Product.find()
          .sort({ updatedAt: -1 })
          .limit(6)
          .select("name slug updatedAt price"),
      ]);
    res.json({
      totalProducts,
      totalCategories,
      bestSellers,
      newArrivals,
      recent,
    });
  }),
);
export default r;
