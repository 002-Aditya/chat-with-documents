import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional } from "sequelize";
import { sequelize } from "../../config/database.js";

export type MessageRole = "user" | "assistant";

export class Message extends Model<InferAttributes<Message>, InferCreationAttributes<Message>> {
  declare message_id: CreationOptional<string>;
  declare conversation_id: string;
  declare role: MessageRole;
  declare content: string;
  declare is_refusal: CreationOptional<boolean>;
  declare created_at: CreationOptional<Date>;
}

Message.init(
  {
    message_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    conversation_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: { schema: "chat", tableName: "conversations" }, key: "conversation_id" },
    },
    role: {
      type: DataTypes.ENUM("user", "assistant"),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    is_refusal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    created_at: DataTypes.DATE,
  },
  {
    sequelize,
    schema: "chat",
    tableName: "messages",
    updatedAt: false,
  }
);
