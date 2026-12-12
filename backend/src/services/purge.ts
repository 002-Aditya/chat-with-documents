import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import { Document } from "../models/index.js";
import { hardDeleteDocument } from "./document-delete.js";
import { deleteObject } from "./storage.js";

const PURGE_AFTER_DAYS = 30;

/**
 * Hard-deletes soft-deleted documents older than PURGE_AFTER_DAYS.
 * Removes their citations, chunks, versions, and R2 objects.
 * Note: The main delete route already does immediate hard deletion,
 * so this is a safety net for any orphaned soft-deleted records.
 */
export async function purgeDeletedDocuments(): Promise<number> {
  const cutoff = new Date(Date.now() - PURGE_AFTER_DAYS * 24 * 60 * 60 * 1000);

  const docs = await Document.findAll({
    where: {
      deleted_at: { [Op.ne]: null, [Op.lt]: cutoff },
    },
    paranoid: false,
  });

  if (docs.length === 0) return 0;

  let purged = 0;

  for (const doc of docs) {
    const transaction = await sequelize.transaction();
    try {
      const storageKeys = await hardDeleteDocument(doc, transaction);
      await transaction.commit();

      // Delete R2 objects (best effort)
      for (const key of storageKeys) {
        await deleteObject(key).catch((err) =>
          console.error(`Failed to delete R2 object ${key}:`, err)
        );
      }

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
