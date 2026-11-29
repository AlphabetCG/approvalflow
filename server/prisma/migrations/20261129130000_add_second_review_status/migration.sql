-- F-07 (D-34). Only the new enum value: PostgreSQL cannot use a value in the
-- transaction that adds it, so the CHECK that names 'SECOND_REVIEW' is in the next migration.

-- AlterEnum
ALTER TYPE "RequestStatus" ADD VALUE 'SECOND_REVIEW';
