-- Rollback of 20261230110000_document_sent_letterhead. Loses which documents were sent (all become visible again under
-- the old code) and the typed letterhead.
BEGIN;
DROP TABLE IF EXISTS "Letterhead";
ALTER TABLE "Document" DROP COLUMN IF EXISTS "sentAt";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261230110000_document_sent_letterhead';
COMMIT;
