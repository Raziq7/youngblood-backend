import mongoose from "mongoose";

export class AppError extends Error {
  constructor(message, statusCode = 400, code = "REQUEST_ERROR") {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

// Handles errors from asynchronous controllers
export const wrap = (fn) => (req, res, next) => {
  Promise.resolve()
    .then(() => fn(req, res, next))
    .catch(next);
};

// Optional alias for compatibility
export const asyncHandler = wrap;

// Handles unknown API routes
export const notFound = (req, res, next) => {
  next(new AppError("API endpoint not found", 404, "NOT_FOUND"));
};

// Global error handler
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";
  let code = typeof err.code === "string"
    ? err.code
    : "INTERNAL_ERROR";

  let details;

  if (err instanceof mongoose.Error.CastError) {
    status = 400;
    code = "INVALID_ID";
    message = `Invalid value for ${err.path}`;
  }

  else if (err.name === "ValidationError") {
    status = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";

    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  else if (err.name === "ZodError") {
    status = 400;
    code = "VALIDATION_ERROR";
    message = "Please correct the invalid fields";

    details = err.issues?.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
  }

  else if (err.code === 11000) {
    status = 409;
    code = "DUPLICATE_VALUE";

    const field = Object.keys(err.keyPattern || {})[0] || "value";
    message = `${field} already exists`;
  }

  else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    code = "UPLOAD_ERROR";
    message = err.message;
  }

  else if (err.name === "JsonWebTokenError") {
    status = 401;
    code = "INVALID_TOKEN";
    message = "Invalid authentication token";
  }

  else if (err.name === "TokenExpiredError") {
    status = 401;
    code = "TOKEN_EXPIRED";
    message = "Session expired. Please log in again";
  }

  else if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    "body" in err
  ) {
    status = 400;
    code = "INVALID_JSON";
    message = "Invalid JSON request body";
  }

  if (!Number.isInteger(status) || status < 400 || status > 599) {
    status = 500;
  }

  if (status >= 500) {
    console.error("Server error:", err);

    if (process.env.NODE_ENV === "production") {
      message = "Internal server error. Please try again later";
      code = "INTERNAL_ERROR";
    }
  }

  return res.status(status).json({
    success: false,
    error: message,
    code,
    ...(details ? { details } : {}),
  });
};