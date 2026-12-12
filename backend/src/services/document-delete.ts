import type { Transaction } from "sequelize";
import {
  Document,
  DocumentVersion,
  DocumentChunk,
  MessageCitation,
} from "../models/index.js";

/**
 * Hard-deletes a document and all dependent DB records (citations, chunks, versions)
 * inside an existing transaction. Returns storage keys for best-effort R2 cleanup.
 */
export async function hardDeleteDocument(
  doc: Document,
  transaction: Transaction
): Promise<string[]> {
  const versions = await DocumentVersion.findAll({
    where: { document_id: doc.document_id },
    transaction,
  });

  const storageKeys = versions
    .map((v) => v.storage_key)
    .filter((k): k is string => !!k);

  const versionIds = versions.map((v) => v.document_version_id);

  if (versionIds.length > 0) {
    const chunks = await DocumentChunk.findAll({
      where: { document_version_id: versionIds },
      attributes: ["document_chunk_id"],
      transaction,
    });
    const chunkIds = chunks.map((c) => c.document_chunk_id);

    if (chunkIds.length > 0) {
      await MessageCitation.destroy({
        where: { document_chunk_id: chunkIds },
        transaction,
      });
    }

    await DocumentChunk.destroy({
      where: { document_version_id: versionIds },
      transaction,
    });

    await DocumentVersion.destroy({
      where: { document_id: doc.document_id },
      transaction,
    });
  }

  await doc.destroy({ force: true, transaction });

  return storageKeys;
}
