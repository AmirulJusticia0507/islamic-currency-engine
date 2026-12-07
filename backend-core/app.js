require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const { ensureKeysExist, getPublicKey } = require("./utils/keys");
const { sequelize } = require("./models");
const { seedAcl } = require("./config/seedAcl");
const walletRoutes = require("./routes/wallet.routes");
const transactionRoutes = require("./routes/transaction.routes");
const legalRoutes = require("./routes/legal.routes");
const reserveRoutes = require("./routes/reserve.routes");
const biometricRoutes = require("./routes/biometric.routes");
const qrisRoutes = require("./routes/qris.routes");
const authRoutes = require("./routes/auth.routes");
const oracleRoutes = require("./routes/oracle.routes");
const escrowRoutes = require("./routes/escrow.routes");
const auditRoutes = require("./routes/audit.routes");
const notificationRoutes = require("./routes/notification.routes");
const { notFound, errorHandler } = require("./middleware");

const app = express();
app.disable("etag");

app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin tidak diizinkan oleh konfigurasi CORS"));
  },
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

// Vercel invokes the Express app directly, so server.js startup hooks do not run there.
let databaseReady;
app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      databaseReady = (async () => {
        await sequelize.authenticate();
        await sequelize.sync({ alter: false });
        await seedAcl();
      })().catch((err) => {
        databaseReady = null;
        throw err;
      });
    }
    await databaseReady;
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/health", (req, res) => res.json({ status: "ok", engine: "islamic-currency-engine", time: new Date().toISOString() }));
app.get("/public-key", (req, res) => res.json({ public_key: getPublicKey() }));

app.use("/api/auth", authRoutes);
app.use("/api/wallets", walletRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/legal", legalRoutes);
app.use("/api/reserves", reserveRoutes);
app.use("/api/biometric", biometricRoutes);
app.use("/api/qris", qrisRoutes);
app.use("/api/oracle", oracleRoutes);
app.use("/api/escrows", escrowRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

ensureKeysExist();
