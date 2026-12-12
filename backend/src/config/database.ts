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

export async function bootstrapDatabase(): Promise<void> {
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
