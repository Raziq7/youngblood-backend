import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDb } from "./config/db.js";
import User from "./models/User.js";
import Category from "./models/Category.js";
import Product from "./models/Product.js";
if (
  !process.env.ADMIN_EMAIL ||
  !process.env.ADMIN_PASSWORD ||
  process.env.ADMIN_PASSWORD.length < 12
)
  throw new Error(
    "Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) before seeding",
  );
await connectDb();
const email = process.env.ADMIN_EMAIL.toLowerCase();
if (!(await User.exists({ email })))
  await User.create({
    email,
    passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
    role: "admin",
  });
const categories = [
  { name: "T-Shirts", slug: "t-shirts" },
  { name: "Hoodies", slug: "hoodies" },
  { name: "Accessories", slug: "accessories" },
];
for (const c of categories)
  await Category.updateOne(
    { slug: c.slug },
    { $setOnInsert: c },
    { upsert: true },
  );
console.log(
  "Admin and example categories ready. Add real products through /admin.",
);
process.exit(0);
