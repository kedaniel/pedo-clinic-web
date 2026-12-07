-- Rollback of 20261207150300_visits_and_documents. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "PrescriptionItem";
DROP TABLE IF EXISTS "Document";
DROP TABLE IF EXISTS "VisitCommentRevision";
DROP TABLE IF EXISTS "VisitComment";
DROP TABLE IF EXISTS "Visit";
DROP TABLE IF EXISTS "VisitType";
DROP TYPE IF EXISTS "DocumentKind";
DROP TYPE IF EXISTS "CommentVisibility";
DROP TYPE IF EXISTS "VisitKind";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150300_visits_and_documents';
COMMIT;
