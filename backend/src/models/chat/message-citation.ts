import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export class MessageCitation extends Model<InferAttributes<MessageCitation>, InferCreationAttributes<MessageCitation>> {
  declare message_citation_id: CreationOptional<string>;
  declare message_id: string;
  declare document_chunk_id: string;
  declare page_number: number;
  declare quoted_snippet: string;
}

MessageCitation.init(
  {
    message_citation_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    message_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "chat", tableName: "messages" }, key: "message_id" },
    },
    document_chunk_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "documents", tableName: "document_chunks" }, key: "document_chunk_id" },
    },
    page_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quoted_snippet: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    sequelize,
    schema: "chat",
    tableName: "message_citations",
    timestamps: false,
  }
);
