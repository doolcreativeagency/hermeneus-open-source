import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getPublicSettings, getOrCreateSettings } from "@/lib/settings";
import { getLanguageLabel } from "@/lib/languages";
import { t } from "@/lib/i18n";

export async function GET() {
  const user = await requireAuth();
  if (!user) {
    return NextResponse.json({ error: t.api.unauthorized }, { status: 401 });
  }

  const settings = await getOrCreateSettings();
  const publicSettings = getPublicSettings(settings);

  return NextResponse.json({
    ...publicSettings,
    showDebug: user.role === "admin" && settings.showDebugToAdmin,
    languages: publicSettings.allowedTargetLanguages.map((code) => ({
      code,
      label: getLanguageLabel(code),
    })),
  });
}
