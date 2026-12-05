import mongoose from "mongoose";
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    alt: { type: String, default: "" },
  },
  { _id: true },
);
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    shortDescription: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null, min: 0 },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    images: { type: [imageSchema], default: [] },
    primaryImageIndex: { type: Number, default: 0, min: 0 },
    inStock: { type: Boolean, default: true },
    bestSeller: { type: Boolean, default: false },
    newArrival: { type: Boolean, default: false },
    specifications: { type: Map, of: String, default: {} },
    salesCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
schema.index({ name: "text", description: "text" });
schema.index({ category: 1, price: 1 });
export default mongoose.model("Product", schema);
