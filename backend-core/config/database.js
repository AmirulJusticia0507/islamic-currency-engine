require("dotenv").config();
const path = require("path");
const fs = require("fs");
const { Sequelize } = require("sequelize");

const dialect = process.env.DB_DIALECT || "sqlite";

let sequelize;

if (dialect === "sqlite") {
  const sqlitePath = path.resolve(__dirname, "..", process.env.SQLITE_PATH || "./data/idce.sqlite");
  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  sequelize = new Sequelize({
    dialect: "sqlite",
    storage: sqlitePath,
    logging: false,
  });
} else if (dialect === "postgres") {
  // Sequelize loads PostgreSQL drivers dynamically; import explicitly so serverless bundlers include it.
  require("pg");
  // CockroachDB (NewSQL) menggunakan protokol PostgreSQL
  const postgresOptions = {
      host: process.env.COCKROACH_HOST || "127.0.0.1",
      port: parseInt(process.env.COCKROACH_PORT || "26257", 10),
      dialect: "postgres",
      dialectOptions: { ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10000 },
      logging: false,
      pool: { max: 5, min: 0, idle: 10000, acquire: 10000 },
  };

  if (process.env.DATABASE_URL) {
    // Provider-managed PostgreSQL (Neon, etc.) supplies a complete connection URI.
    // Neon URLs omit the port; don't inherit CockroachDB's default port 26257.
    postgresOptions.port = 5432;
    sequelize = new Sequelize(process.env.DATABASE_URL, postgresOptions);
  } else {
    postgresOptions.dialectOptions.ssl = process.env.COCKROACH_SSL === "true"
      ? { rejectUnauthorized: false }
      : undefined;
    sequelize = new Sequelize(
      process.env.COCKROACH_DB || "islamic_currency_db",
      process.env.COCKROACH_USER || "root",
      process.env.COCKROACH_PASSWORD || "",
      postgresOptions
    );
  }
} else {
  throw new Error(`DB_DIALECT tidak dikenal: "${dialect}". Gunakan "sqlite" (dev) atau "postgres" (CockroachDB).`);
}

module.exports = sequelize;
