import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};

export async function register(req, res) {
  const { email, password } = req.body || {};

  // Validate input
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 254 ||
    password.length < 8 ||
    password.length > 256
  ) {
    return res.status(400).json({
      error: "Invalid email or password. Password must be 8-256 characters.",
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Check existing user
  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    return res.status(409).json({
      error: "An account with this email already exists",
    });
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
    role: "editor",
  });

  // Generate JWT
  const token = jwt.sign(
    {
      sub: user.id,
      version: user.tokenVersion,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "8h",
      algorithm: "HS256",
    },
  );

  // Set session cookie
  res
    .cookie("yb_session", token, cookieOptions)
    .status(201)
    .json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 254 ||
    password.length > 256
  )
    return res.status(400).json({ error: "Invalid credentials" });
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Invalid credentials" });
  const token = jwt.sign(
    { sub: user.id, version: user.tokenVersion, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h", algorithm: "HS256" },
  );
  res
    .cookie("yb_session", token, cookieOptions)
    .json({ user: { id: user.id, email: user.email, role: user.role } });
}
export async function logout(req, res) {
  if (req.user) {
    req.user.tokenVersion += 1;
    await req.user.save();
  }
  res
    .clearCookie("yb_session", { ...cookieOptions, maxAge: undefined })
    .json({ ok: true });
}
export function me(req, res) {
  res.json({
    user: { id: req.user.id, email: req.user.email, role: req.user.role },
  });
}
