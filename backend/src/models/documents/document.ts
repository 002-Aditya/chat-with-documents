import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export class Document extends Model<InferAttributes<Document>, InferCreationAttributes<Document>> {
  declare document_id: CreationOptional<string>;
  declare user_id: string;
  declare title: string;
  declare category: CreationOptional<string | null>;
  declare current_version_id: CreationOptional<string | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;
  declare deleted_at: CreationOptional<Date | null>;
}

Document.init(
  {
    document_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "auth", tableName: "users" }, key: "user_id" },
    },
    title: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    current_version_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
    deleted_at: DataTypes.DATE,
  },
  {
    sequelize,
    schema: "documents",
    tableName: "documents",
    paranoid: true,
  }
);
