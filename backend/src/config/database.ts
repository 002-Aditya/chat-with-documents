import { Sequelize } from "sequelize";
import { env } from "./env.js";

export const sequelize = new Sequelize({
  dialect: "postgres",
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  username: env.DB_USER,
  password: env.DB_PASSWORD,
  logging: env.NODE_ENV === "development" ? console.log : false,
  define: {
    underscored: true,
    timestamps: true,
  },
});

/**
 * Connect to the default "postgres" database and create the target database
 * if it doesn't exist yet.
 */
async function ensureDatabaseExists(): Promise<void> {
  const adminDb = new Sequelize({
    dialect: "postgres",
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: "postgres",
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    logging: false,
  });

  try {
    await adminDb.authenticate();

    const [results] = (await adminDb.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      { bind: [env.DB_NAME] }
    )) as [Array<Record<string, unknown>>, unknown];

    if (results.length === 0) {
      await adminDb.query(`CREATE DATABASE "${env.DB_NAME}"`);
      console.log(`Created database "${env.DB_NAME}"`);
    } else {
      console.log(`Database "${env.DB_NAME}" already exists`);
    }
  } finally {
    await adminDb.close();
  }
}

export async function bootstrapDatabase(): Promise<void> {
  // 0. Create the database if it doesn't exist
  await ensureDatabaseExists();

  // 1. Connect to the target database
  await sequelize.authenticate();
  console.log("Connected to database");

  // 2. Create schemas
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS auth;");
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS documents;");
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS chat;");

  // 3. Enable pgvector extension
  await sequelize.query("CREATE EXTENSION IF NOT EXISTS vector;");

  // 4. Sync all models
  await sequelize.sync({ alter: env.NODE_ENV === "development" });

  console.log("Database bootstrapped successfully");
}
