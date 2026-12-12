import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export type ContentType = "text" | "table";

// Embedding dimension for the model we use (Gemini text-embedding-004 = 768)
export const EMBEDDING_DIM = 768;

export class DocumentChunk extends Model<InferAttributes<DocumentChunk>, InferCreationAttributes<DocumentChunk>> {
  declare document_chunk_id: CreationOptional<string>;
  declare document_version_id: string;
  declare user_id: string;
  declare chunk_index: number;
  declare page_number: number;
  declare content: string;
  declare content_type: ContentType;
  declare token_count: number;
  // embedding is managed via raw SQL (pgvector column) — not in the Sequelize model
  declare created_at: CreationOptional<Date>;
}

DocumentChunk.init(
  {
    document_chunk_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    document_version_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "documents", tableName: "document_versions" }, key: "document_version_id" },
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    chunk_index: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    page_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    content_type: {
      type: DataTypes.ENUM("text", "table"),
      allowNull: false,
      defaultValue: "text",
    },
    token_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    // embedding column is added via raw SQL in setupVectorColumn() — not here,
    // because Sequelize has no native pgvector type and alter sync would break it.
    created_at: DataTypes.DATE,
  },
  {
    sequelize,
    schema: "documents",
    tableName: "document_chunks",
    updatedAt: false,
    indexes: [
      { fields: ["user_id"] },
    ],
  }
);
