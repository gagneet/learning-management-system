-- Remove legacy tables/fields (chat, whiteboard, physical uploads + reviews, content assignments, old session
-- attendance, ticket attachments, video recordings, old finance ledger) and move exercises onto level lessons:
-- Exercise.ageLessonId replaces AgeAssessmentLesson.exerciseIds; course lessons and homework courses become optional.

-- DropForeignKey
ALTER TABLE "AcademicProfileLog" DROP CONSTRAINT "AcademicProfileLog_assessmentReviewId_fkey";

-- DropForeignKey
ALTER TABLE "AssessmentReview" DROP CONSTRAINT "AssessmentReview_assessorId_fkey";

-- DropForeignKey
ALTER TABLE "AssessmentReview" DROP CONSTRAINT "AssessmentReview_exerciseAttemptId_fkey";

-- DropForeignKey
ALTER TABLE "AssessmentReview" DROP CONSTRAINT "AssessmentReview_physicalWorkUploadId_fkey";

-- DropForeignKey
ALTER TABLE "AssessmentReview" DROP CONSTRAINT "AssessmentReview_rubricId_fkey";

-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_recipientId_fkey";

-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_senderId_fkey";

-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "ContentAssignment" DROP CONSTRAINT "ContentAssignment_courseId_fkey";

-- DropForeignKey
ALTER TABLE "ContentAssignment" DROP CONSTRAINT "ContentAssignment_exerciseId_fkey";

-- DropForeignKey
ALTER TABLE "ContentAssignment" DROP CONSTRAINT "ContentAssignment_sessionEnrollmentId_fkey";

-- DropForeignKey
ALTER TABLE "ContentAssignment" DROP CONSTRAINT "ContentAssignment_studentId_fkey";

-- DropForeignKey
ALTER TABLE "ContentAssignment" DROP CONSTRAINT "ContentAssignment_tutorId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialTransaction" DROP CONSTRAINT "FinancialTransaction_centerId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialTransaction" DROP CONSTRAINT "FinancialTransaction_userId_fkey";

-- DropForeignKey
ALTER TABLE "PhysicalWorkUpload" DROP CONSTRAINT "PhysicalWorkUpload_exerciseId_fkey";

-- DropForeignKey
ALTER TABLE "PhysicalWorkUpload" DROP CONSTRAINT "PhysicalWorkUpload_sessionEnrollmentId_fkey";

-- DropForeignKey
ALTER TABLE "PhysicalWorkUpload" DROP CONSTRAINT "PhysicalWorkUpload_studentId_fkey";

-- DropForeignKey
ALTER TABLE "PhysicalWorkUpload" DROP CONSTRAINT "PhysicalWorkUpload_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "SessionAttendance" DROP CONSTRAINT "SessionAttendance_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "SessionAttendance" DROP CONSTRAINT "SessionAttendance_userId_fkey";

-- DropForeignKey
ALTER TABLE "TicketAttachment" DROP CONSTRAINT "TicketAttachment_ticketId_fkey";

-- DropForeignKey
ALTER TABLE "TicketAttachment" DROP CONSTRAINT "TicketAttachment_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "VideoRecording" DROP CONSTRAINT "VideoRecording_centreId_fkey";

-- DropForeignKey
ALTER TABLE "VideoRecording" DROP CONSTRAINT "VideoRecording_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "WhiteboardState" DROP CONSTRAINT "WhiteboardState_centreId_fkey";

-- DropForeignKey
ALTER TABLE "WhiteboardState" DROP CONSTRAINT "WhiteboardState_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "WhiteboardState" DROP CONSTRAINT "WhiteboardState_studentId_fkey";

-- AlterTable
ALTER TABLE "AcademicProfileLog" DROP COLUMN "assessmentReviewId";

-- AlterTable
ALTER TABLE "AgeAssessmentLesson" DROP COLUMN "exerciseIds";

-- AlterTable
ALTER TABLE "Exercise" ADD COLUMN     "ageLessonId" TEXT,
ALTER COLUMN "lessonId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "HomeworkAssignment" ALTER COLUMN "courseId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Session" DROP COLUMN "joinUrl",
DROP COLUMN "providerMeetingId",
DROP COLUMN "recordingStartedAt",
DROP COLUMN "transcriptUrl";

-- DropTable
DROP TABLE "AssessmentReview";

-- DropTable
DROP TABLE "ChatMessage";

-- DropTable
DROP TABLE "ContentAssignment";

-- DropTable
DROP TABLE "FinancialTransaction";

-- DropTable
DROP TABLE "PhysicalWorkUpload";

-- DropTable
DROP TABLE "SessionAttendance";

-- DropTable
DROP TABLE "TicketAttachment";

-- DropTable
DROP TABLE "VideoRecording";

-- DropTable
DROP TABLE "WhiteboardState";

-- DropEnum
DROP TYPE "AssessmentStatus";

-- DropEnum
DROP TYPE "ChatMessageType";

-- DropEnum
DROP TYPE "RecordingStatus";

-- DropEnum
DROP TYPE "TransactionType";

-- CreateIndex
CREATE INDEX "Exercise_ageLessonId_sequenceOrder_idx" ON "Exercise"("ageLessonId", "sequenceOrder");

-- AddForeignKey
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_ageLessonId_fkey" FOREIGN KEY ("ageLessonId") REFERENCES "AgeAssessmentLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

