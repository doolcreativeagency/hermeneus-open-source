-- AlterEnum
ALTER TYPE "TranslationEndReason" ADD VALUE 'admin_stopped';

-- AlterTable
ALTER TABLE "translation_sessions" ADD COLUMN "client_ip" TEXT,
ADD COLUMN "client_country" TEXT,
ADD COLUMN "client_city" TEXT,
ADD COLUMN "connected_at" TIMESTAMP(3),
ADD COLUMN "admin_stopped_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "translation_sessions_status_last_heartbeat_at_idx" ON "translation_sessions"("status", "last_heartbeat_at");
