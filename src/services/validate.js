import { z } from "zod";
export const slug = z
  .string()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2, "Product slug is required")
    .max(150, "Slug is too long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
  description: z.string().max(1000).default(""),
});
const imageSchema = z.object({
  url: z.string().url().max(2048),
  publicId: z.string().max(500).default(""),
  alt: z.string().max(300).default(""),
});
export const productSchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    slug: z
      .string()
      .trim()
      .min(2, "Product slug is required")
      .max(150, "Slug is too long")
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
    description: z.string().min(2).max(10000),
    shortDescription: z.string().max(500).default(""),
    price: z.number().finite().nonnegative(),
    originalPrice: z.number().finite().nonnegative().nullable().optional(),
    category: z.string().regex(/^[a-f0-9]{24}$/i),
    images: z.array(imageSchema).max(12).default([]),
    primaryImageIndex: z.number().int().min(0).default(0),
    inStock: z.boolean().default(true),
    bestSeller: z.boolean().default(false),
    newArrival: z.boolean().default(false),
    specifications: z.record(z.string().max(500)).default({}),
  })
  .refine(
    (p) => p.images.length === 0 || p.primaryImageIndex < p.images.length,
    { message: "Primary image index invalid", path: ["primaryImageIndex"] },
  )
  .refine((p) => p.originalPrice == null || p.originalPrice >= p.price, {
    message: "Original price must not be lower than price",
    path: ["originalPrice"],
  });
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const error = new Error("Validation failed");
    error.status = 400;
    error.details = result.error.flatten();
    throw error;
  }
  return result.data;
}
