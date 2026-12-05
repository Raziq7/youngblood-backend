import jwt from "jsonwebtoken";
import User from "../models/User.js";
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.yb_session;
    if (!token)
      return res.status(401).json({ error: "Authentication required" });
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.version)
      return res.status(401).json({ error: "Session expired" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Session expired" });
  }
}
export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ error: "Admin permission required" });
  next();
}
export function requireEditor(req, res, next) {
  if (!["admin", "editor"].includes(req.user?.role))
    return res.status(403).json({ error: "Permission denied" });
  next();
}
export function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  const allowed = process.env.FRONTEND_URL;
  if (origin && origin !== allowed)
    return res.status(403).json({ error: "Invalid origin" });
  next();
}
