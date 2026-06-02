import { hashSafetyIdentifier } from "@/lib/crypto";
import { t } from "@/lib/i18n";

export const OPENAI_TRANSLATION_MODEL = "gpt-realtime-translate";
export const OPENAI_TRANSCRIPTION_MODEL = "gpt-realtime-whisper";
export const TRANSLATION_CLIENT_SECRET_URL =
  "https://api.openai.com/v1/realtime/translations/client_secrets";
export const TRANSCRIPTION_CLIENT_SECRET_URL =
  "https://api.openai.com/v1/realtime/client_secrets";

export function extractClientSecret(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;

  if (typeof data.value === "string") {
    return data.value;
  }

  if (typeof data.client_secret === "string") {
    return data.client_secret;
  }

  if (data.client_secret && typeof data.client_secret === "object") {
    const nested = data.client_secret as Record<string, unknown>;
    if (typeof nested.value === "string") {
      return nested.value;
    }
  }

  return null;
}

export async function createTranslationClientSecret(params: {
  apiKey: string;
  userId: string;
  targetLanguage: string;
}) {
  const response = await fetch(TRANSLATION_CLIENT_SECRET_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
      "OpenAI-Safety-Identifier": hashSafetyIdentifier(params.userId),
    },
    body: JSON.stringify({
      session: {
        model: OPENAI_TRANSLATION_MODEL,
        audio: {
          input: {
            noise_reduction: { type: "near_field" },
          },
          output: { language: params.targetLanguage },
        },
      },
    }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body &&
      "error" in body &&
      typeof (body as { error?: { message?: string } }).error?.message === "string"
        ? (body as { error: { message: string } }).error.message
        : t.api.openAiSessionFailed;
    return { ok: false as const, status: response.status, message, body };
  }

  const clientSecret = extractClientSecret(body);
  if (!clientSecret) {
    return {
      ok: false as const,
      status: 500,
      message: t.api.openAiSessionFailed,
      body,
    };
  }

  return { ok: true as const, clientSecret, body };
}

function transcriptionLanguageHint(sourceLanguage: string) {
  if (!sourceLanguage || sourceLanguage === "auto") {
    return undefined;
  }
  return sourceLanguage;
}

export async function createTranscriptionClientSecret(params: {
  apiKey: string;
  userId: string;
  sourceLanguage?: string;
}) {
  const language = transcriptionLanguageHint(params.sourceLanguage ?? "auto");

  const session: Record<string, unknown> = {
    type: "transcription",
    audio: {
      input: {
        format: { type: "audio/pcm", rate: 24000 },
        transcription: {
          model: OPENAI_TRANSCRIPTION_MODEL,
          ...(language ? { language } : {}),
        },
        turn_detection: null,
      },
    },
  };

  const response = await fetch(TRANSCRIPTION_CLIENT_SECRET_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
      "OpenAI-Safety-Identifier": hashSafetyIdentifier(params.userId),
    },
    body: JSON.stringify({ session }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body &&
      "error" in body &&
      typeof (body as { error?: { message?: string } }).error?.message === "string"
        ? (body as { error: { message: string } }).error.message
        : t.api.openAiTranscriptionFailed;
    return { ok: false as const, status: response.status, message, body };
  }

  const clientSecret = extractClientSecret(body);
  if (!clientSecret) {
    return {
      ok: false as const,
      status: 500,
      message: t.api.openAiTranscriptionFailed,
      body,
    };
  }

  return { ok: true as const, clientSecret, body };
}

export async function testOpenAiConnection(apiKey: string) {
  const response = await fetch(TRANSLATION_CLIENT_SECRET_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "OpenAI-Safety-Identifier": hashSafetyIdentifier("connection-test"),
    },
    body: JSON.stringify({
      session: {
        model: OPENAI_TRANSLATION_MODEL,
        audio: {
          output: { language: "es" },
        },
      },
    }),
  });

  if (response.ok) {
    return { ok: true as const };
  }

  const body = await response.json().catch(() => ({}));
  const message =
    typeof body === "object" &&
    body &&
    "error" in body &&
    typeof (body as { error?: { message?: string } }).error?.message === "string"
      ? (body as { error: { message: string } }).error.message
      : `${t.api.openAiTestFailed} (${response.status})`;

  return { ok: false as const, message };
}
