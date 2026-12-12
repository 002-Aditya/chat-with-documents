import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import { Document, DocumentVersion, DocumentChunk } from "../models/index.js";
import { deletePrefix } from "./storage.js";

const PURGE_AFTER_DAYS = 30;

/**
 * Hard-deletes soft-deleted documents older than PURGE_AFTER_DAYS.
 * Removes their versions, chunks, embeddings, and R2 objects.
 * Paranoid mode doesn't cascade, so we handle it manually.
 */
export async function purgeDeletedDocuments(): Promise<number> {
  const cutoff = new Date(Date.now() - PURGE_AFTER_DAYS * 24 * 60 * 60 * 1000);

  // Find soft-deleted documents past the purge window
  const docs = await Document.findAll({
    where: {
      deleted_at: { [Op.ne]: null, [Op.lt]: cutoff },
    },
    paranoid: false, // include soft-deleted
  });

  if (docs.length === 0) return 0;

  let purged = 0;

  for (const doc of docs) {
    const transaction = await sequelize.transaction();
    try {
      // Get all versions for this document
      const versions = await DocumentVersion.findAll({
        where: { document_id: doc.document_id },
        transaction,
      });

      // Delete chunks for each version
      for (const version of versions) {
        await DocumentChunk.destroy({
          where: { document_version_id: version.document_version_id },
          transaction,
        });
      }

      // Delete versions
      await DocumentVersion.destroy({
        where: { document_id: doc.document_id },
        transaction,
      });

      // Hard delete the document
      await doc.destroy({ force: true, transaction });

      await transaction.commit();

      // Delete R2 objects (outside transaction — best effort)
      const r2Prefix = `users/${doc.user_id}/documents/${doc.document_id}/`;
      await deletePrefix(r2Prefix).catch((err) =>
        console.error(`Failed to purge R2 prefix ${r2Prefix}:`, err)
      );

      purged++;
    } catch (err) {
      await transaction.rollback();
      console.error(`Failed to purge document ${doc.document_id}:`, err);
    }
  }

  console.log(`Purged ${purged} documents`);
  return purged;
}

/**
 * Run the purge job on an interval.
 */
export function startPurgeScheduler(intervalMs = 24 * 60 * 60 * 1000): NodeJS.Timeout {
  console.log("Purge scheduler started");
  return setInterval(() => {
    purgeDeletedDocuments().catch((err) =>
      console.error("Purge job failed:", err)
    );
  }, intervalMs);
}
