
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { connectDb } from "./config/db.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error.js";

if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32
) {
  throw new Error("Configure MONGODB_URI and a 32+ character JWT_SECRET");
}

const app = express();
app.disable("x-powered-by");

const allowedOrigins = [
  "https://test.youngblood.lk",
  "https://youngblood.lk",
  "https://www.youngblood.lk",
];

app.use(helmet());
app.use(compression());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked by CORS:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use("/api", routes);

app.use((req, res) =>
  res.status(404).json({ error: "Route not found" })
);

app.use((err, req, res, next) => {
  if (err.details) {
    return res
      .status(err.status || 400)
      .json({ error: err.message, details: err.details });
  }

  errorHandler(err, req, res, next);
});

await connectDb();

app.listen(process.env.PORT || 4000, () =>
  console.log(`Youngblood API listening on ${process.env.PORT || 4000}`)
);
