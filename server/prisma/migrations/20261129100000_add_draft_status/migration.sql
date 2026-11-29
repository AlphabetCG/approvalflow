-- F-05 (D-19, D-22). Only the new enum values: PostgreSQL cannot use a value in
-- the transaction that adds it, so the CHECK that names 'DRAFT' is in the next migration.

-- AlterEnum
ALTER TYPE "RequestStatus" ADD VALUE 'DRAFT';

-- AlterEnum
ALTER TYPE "HistoryAction" ADD VALUE 'CREATE_DRAFT';
