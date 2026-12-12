import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export type ContentType = "text" | "table";

// Embedding dimension for the model we use (bge-small-en-v1.5 = 384)
export const EMBEDDING_DIM = 384;

export class DocumentChunk extends Model<InferAttributes<DocumentChunk>, InferCreationAttributes<DocumentChunk>> {
  declare document_chunk_id: CreationOptional<string>;
  declare document_version_id: string;
  declare user_id: string;
  declare chunk_index: number;
  declare page_number: number;
  declare content: string;
  declare content_type: ContentType;
  declare token_count: number;
  declare embedding: CreationOptional<number[] | null>;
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
    // pgvector column — Sequelize doesn't have native vector type,
    // so we use a raw query in the afterSync hook to add the column
    // and indexes. The column is managed via raw SQL.
    embedding: {
      type: DataTypes.ARRAY(DataTypes.FLOAT),
      allowNull: true,
    },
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
