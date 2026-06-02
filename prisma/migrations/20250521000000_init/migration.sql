-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'user');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('active', 'disabled');

-- CreateEnum
CREATE TYPE "TranslationSessionStatus" AS ENUM ('created', 'connecting', 'active', 'ended', 'failed');

-- CreateEnum
CREATE TYPE "TranslationEndReason" AS ENUM ('user_stopped', 'time_limit_reached', 'connection_failed', 'permission_denied', 'server_error');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'user',
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "openai_api_key_encrypted" TEXT,
    "default_source_language" TEXT NOT NULL DEFAULT 'auto',
    "default_target_language" TEXT NOT NULL DEFAULT 'es',
    "allowed_target_languages" TEXT[] DEFAULT ARRAY['es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh']::TEXT[],
    "allow_user_language_selection" BOOLEAN NOT NULL DEFAULT true,
    "max_active_minutes_per_session" INTEGER NOT NULL DEFAULT 20,
    "allow_original_audio_locally" BOOLEAN NOT NULL DEFAULT false,
    "show_debug_to_admin" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "translation_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "source_language" TEXT NOT NULL DEFAULT 'auto',
    "target_language" TEXT NOT NULL,
    "started_at" TIMESTAMP(3),
    "ended_at" TIMESTAMP(3),
    "last_heartbeat_at" TIMESTAMP(3),
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,
    "status" "TranslationSessionStatus" NOT NULL DEFAULT 'created',
    "end_reason" "TranslationEndReason",
    "openai_model" TEXT NOT NULL DEFAULT 'gpt-realtime-translate',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "translation_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "translation_sessions_user_id_idx" ON "translation_sessions"("user_id");

-- CreateIndex
CREATE INDEX "translation_sessions_status_idx" ON "translation_sessions"("status");

-- CreateIndex
CREATE INDEX "translation_sessions_created_at_idx" ON "translation_sessions"("created_at");

-- AddForeignKey
ALTER TABLE "translation_sessions" ADD CONSTRAINT "translation_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
