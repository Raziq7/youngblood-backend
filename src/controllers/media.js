import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
      return cb(
        Object.assign(new Error("Only JPEG, PNG or WebP images allowed"), {
          status: 400,
        }),
      );
    cb(null, true);
  },
});
function setup() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  )
    throw Object.assign(new Error("Cloudinary is not configured"), {
      status: 503,
    });
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}
export async function uploadImages(req, res) {
  setup();
  if (!req.files?.length)
    return res.status(400).json({ error: "Select images to upload" });
  const items = [];
  for (const file of req.files) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "youngblood/products", resource_type: "image" },
        (e, r) => (e ? reject(e) : resolve(r)),
      );
      stream.end(file.buffer);
    });
    items.push({ url: result.secure_url, publicId: result.public_id, alt: "" });
  }
  res.status(201).json({ images: items });
}
export async function deleteImage(req, res) {
  setup();
  const publicId = req.body?.publicId;
  if (
    typeof publicId !== "string" ||
    !publicId.startsWith("youngblood/products/")
  )
    return res.status(400).json({ error: "Invalid image identifier" });
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  res.json({ ok: true });
}
