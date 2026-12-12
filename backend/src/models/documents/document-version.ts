import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export type ProcessingStatus = "pending" | "processing" | "ready" | "failed";

export class DocumentVersion extends Model<InferAttributes<DocumentVersion>, InferCreationAttributes<DocumentVersion>> {
  declare document_version_id: CreationOptional<string>;
  declare document_id: string;
  declare version_number: number;
  declare original_file_name: string;
  declare mime_type: string;
  declare file_size_bytes: number;
  declare storage_key: string;
  declare checksum_sha256: string;
  declare processing_status: CreationOptional<ProcessingStatus>;
  declare error_message: CreationOptional<string | null>;
  declare page_count: CreationOptional<number | null>;
  declare is_active: CreationOptional<boolean>;
  declare created_at: CreationOptional<Date>;
}

DocumentVersion.init(
  {
    document_version_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    document_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "documents", tableName: "documents" }, key: "document_id" },
    },
    version_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    original_file_name: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    mime_type: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    file_size_bytes: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    storage_key: {
      type: DataTypes.STRING(1000),
      allowNull: false,
    },
    checksum_sha256: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    processing_status: {
      type: DataTypes.ENUM("pending", "processing", "ready", "failed"),
      defaultValue: "pending",
      allowNull: false,
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    page_count: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
    created_at: DataTypes.DATE,
  },
  {
    sequelize,
    schema: "documents",
    tableName: "document_versions",
    updatedAt: false,
  }
);
