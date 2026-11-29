-- F-07 (D-35): the second-stage reviewer, set by the stage-1 approval above D-02.

-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "secondReviewerId" TEXT;

-- CreateIndex
CREATE INDEX "Request_secondReviewerId_status_idx" ON "Request"("secondReviewerId", "status");

-- AddForeignKey
ALTER TABLE "Request" ADD CONSTRAINT "Request_secondReviewerId_fkey" FOREIGN KEY ("secondReviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Added by hand (F-07): Prisma cannot express CHECK constraints in schema.prisma.
-- The second reviewer is never the requester or the stage-1 reviewer (D-35).
ALTER TABLE "Request" ADD CONSTRAINT "Request_second_reviewer_distinct"
  CHECK ("secondReviewerId" IS NULL OR ("secondReviewerId" <> "requesterId" AND "secondReviewerId" <> "reviewerId"));
-- A request in SECOND_REVIEW always has its second reviewer (D-34).
ALTER TABLE "Request" ADD CONSTRAINT "Request_second_review_has_reviewer"
  CHECK ("secondReviewerId" IS NOT NULL OR "status" <> 'SECOND_REVIEW');
