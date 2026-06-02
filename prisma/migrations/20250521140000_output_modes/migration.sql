-- AlterTable
ALTER TABLE "app_settings" ADD COLUMN "default_output_mode" TEXT NOT NULL DEFAULT 'voice',
ADD COLUMN "allowed_output_modes" TEXT[] DEFAULT ARRAY['voice', 'text']::TEXT[];

-- AlterTable
ALTER TABLE "translation_sessions" ADD COLUMN "output_mode" TEXT NOT NULL DEFAULT 'voice',
ADD COLUMN "transcription_model" TEXT,
ADD COLUMN "transcript_enabled" BOOLEAN NOT NULL DEFAULT false;
