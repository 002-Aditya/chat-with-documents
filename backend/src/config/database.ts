import { Sequelize } from "sequelize";
import { env } from "./env.js";

export const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: "postgres",
  logging: env.NODE_ENV === "development" ? console.log : false,
  define: {
    underscored: true,
    timestamps: true,
  },
  dialectOptions: {
    useUTC: true,
  },
});

/**
 * Connect to the default "postgres" database and create the target database
 * if it doesn't exist yet. This runs before the main sequelize instance connects.
 */
async function ensureDatabaseExists(): Promise<void> {
  const url = new URL(env.DATABASE_URL);
  const dbName = url.pathname.slice(1); // remove leading "/"

  // Connect to the default "postgres" database
  url.pathname = "/postgres";
  const adminSequelize = new Sequelize(url.toString(), {
    dialect: "postgres",
    logging: false,
  });

  try {
    const [results] = await adminSequelize.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      { bind: [dbName] }
    ) as [Array<Record<string, unknown>>, unknown];

    if (results.length === 0) {
      // Can't use bind params for CREATE DATABASE, but dbName comes from
      // our own env config, not user input
      await adminSequelize.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created database "${dbName}"`);
    }
  } finally {
    await adminSequelize.close();
  }
}

export async function bootstrapDatabase(): Promise<void> {
  // 0. Create the database if it doesn't exist
  await ensureDatabaseExists();

  // 1. Create schemas
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS auth;");
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS documents;");
  await sequelize.query("CREATE SCHEMA IF NOT EXISTS chat;");

  // 2. Enable pgvector extension
  await sequelize.query("CREATE EXTENSION IF NOT EXISTS vector;");

  // 3. Sync all models
  await sequelize.sync({ alter: env.NODE_ENV === "development" });

  console.log("Database bootstrapped successfully");
}
