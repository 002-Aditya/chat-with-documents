import { sequelize } from "../config/database.js";
import { User } from "./auth/user.js";
import { RefreshToken } from "./auth/refresh-token.js";
import { Document } from "./documents/document.js";
import { DocumentVersion } from "./documents/document-version.js";
import { DocumentChunk, EMBEDDING_DIM } from "./documents/document-chunk.js";
import { Conversation } from "./chat/conversation.js";
import { Message } from "./chat/message.js";
import { MessageCitation } from "./chat/message-citation.js";

// --- Associations ---

// Auth
User.hasMany(RefreshToken, { foreignKey: "user_id" });
RefreshToken.belongsTo(User, { foreignKey: "user_id" });

// Documents
User.hasMany(Document, { foreignKey: "user_id" });
Document.belongsTo(User, { foreignKey: "user_id" });

Document.hasMany(DocumentVersion, { foreignKey: "document_id" });
DocumentVersion.belongsTo(Document, { foreignKey: "document_id" });

DocumentVersion.hasMany(DocumentChunk, { foreignKey: "document_version_id" });
DocumentChunk.belongsTo(DocumentVersion, { foreignKey: "document_version_id" });

// Chat
User.hasMany(Conversation, { foreignKey: "user_id" });
Conversation.belongsTo(User, { foreignKey: "user_id" });

Conversation.hasMany(Message, { foreignKey: "conversation_id" });
Message.belongsTo(Conversation, { foreignKey: "conversation_id" });

Message.hasMany(MessageCitation, { foreignKey: "message_id" });
MessageCitation.belongsTo(Message, { foreignKey: "message_id" });

MessageCitation.belongsTo(DocumentChunk, { foreignKey: "document_chunk_id" });

/**
 * After sequelize.sync(), replace the float[] embedding column with a proper
 * pgvector column and add the HNSW index for cosine similarity search.
 */
export async function setupVectorColumn(): Promise<void> {
  const schema = "documents";
  const table = "document_chunks";

  // Check if the column is already a vector type
  const [result] = await sequelize.query(`
    SELECT data_type FROM information_schema.columns
    WHERE table_schema = '${schema}' AND table_name = '${table}' AND column_name = 'embedding'
  `) as [Array<{ data_type: string }>, unknown];

  if (result.length > 0 && result[0].data_type === "USER-DEFINED") {
    // Already a vector column
    return;
  }

  // Drop the ARRAY column and create a proper vector column
  await sequelize.query(`
    ALTER TABLE ${schema}.${table}
    DROP COLUMN IF EXISTS embedding;
  `);
  await sequelize.query(`
    ALTER TABLE ${schema}.${table}
    ADD COLUMN embedding vector(${EMBEDDING_DIM});
  `);

  // Create HNSW index for cosine similarity
  await sequelize.query(`
    CREATE INDEX IF NOT EXISTS idx_chunks_embedding_hnsw
    ON ${schema}.${table}
    USING hnsw (embedding vector_cosine_ops);
  `);

  console.log("Vector column and HNSW index set up");
}

export {
  User,
  RefreshToken,
  Document,
  DocumentVersion,
  DocumentChunk,
  EMBEDDING_DIM,
  Conversation,
  Message,
  MessageCitation,
};
