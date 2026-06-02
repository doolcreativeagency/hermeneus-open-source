import { NextResponse } from "next/server";
import { requireAdmin, forbiddenResponse } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { t } from "@/lib/i18n";
import { testOpenAiConnection } from "@/lib/openai";
import { getOrCreateSettings } from "@/lib/settings";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const body = await request.json().catch(() => ({}));
  let apiKey: string | null = null;

  if (typeof body.openaiApiKey === "string" && body.openaiApiKey.length > 0) {
    if (!body.openaiApiKey.startsWith("sk-")) {
      return NextResponse.json({ error: t.api.invalidOpenAiKeyFormat }, { status: 400 });
    }
    apiKey = body.openaiApiKey;
  } else {
    const settings = await getOrCreateSettings();
    if (!settings.openaiApiKeyEncrypted) {
      return NextResponse.json({ error: t.api.openAiNotConfigured }, { status: 400 });
    }
    try {
      apiKey = decryptSecret(settings.openaiApiKeyEncrypted);
    } catch {
      return NextResponse.json({ error: t.api.openAiDecryptFailed }, { status: 500 });
    }
  }

  if (!apiKey) {
    return NextResponse.json({ error: t.api.openAiNotConfigured }, { status: 400 });
  }

  const result = await testOpenAiConnection(apiKey);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.message ?? t.api.openAiTestFailed },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, message: t.api.openAiTestSuccess });
}
