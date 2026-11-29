-- F-05 (D-19, D-23): a draft has no reviewer and no submittedAt; createdAt orders drafts.

-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "reviewerId" DROP NOT NULL,
ALTER COLUMN "submittedAt" DROP NOT NULL,
ALTER COLUMN "submittedAt" DROP DEFAULT;

-- Existing rows were all submitted: they were created when they were submitted.
UPDATE "Request" SET "createdAt" = "submittedAt";

-- Added by hand (F-05): Prisma cannot express CHECK constraints in schema.prisma.
-- A DRAFT has neither a reviewer nor a submit time; every other request has both.
-- The name sorts after the F-02 constraints, which PostgreSQL checks first (by name).
ALTER TABLE "Request" ADD CONSTRAINT "Request_status_reviewer_submitted"
  CHECK (("status" = 'DRAFT') = ("reviewerId" IS NULL AND "submittedAt" IS NULL));
