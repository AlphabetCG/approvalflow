-- F-06 (D-29..D-31). Enum values only: a RETURNED request keeps its reviewer and
-- submittedAt, so the F-05 CHECK Request_status_reviewer_submitted already holds.

-- AlterEnum
ALTER TYPE "RequestStatus" ADD VALUE 'RETURNED';

-- AlterEnum
ALTER TYPE "HistoryAction" ADD VALUE 'RETURN';

-- AlterEnum
ALTER TYPE "HistoryAction" ADD VALUE 'RESUBMIT';
