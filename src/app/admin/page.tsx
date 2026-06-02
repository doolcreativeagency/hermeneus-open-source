export const dynamic = "force-dynamic";

import Link from "next/link";
import { Card } from "@/components/ui";
import { getOrCreateSettings, hasConfiguredOpenAiKey } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { t } from "@/lib/i18n";

export default async function AdminOverviewPage() {
  const [settings, users, sessions] = await Promise.all([
    getOrCreateSettings(),
    prisma.user.count(),
    prisma.translationSession.count(),
  ]);

  const openaiConfigured = hasConfiguredOpenAiKey(settings);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.overview.platformStatus}</h2>
        <dl className="mt-6 space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t.admin.overview.users}</dt>
            <dd>{users}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t.admin.overview.sessions}</dt>
            <dd>{sessions}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t.admin.overview.openaiConfigured}</dt>
            <dd>{openaiConfigured ? t.common.yes : t.common.no}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t.admin.overview.maxMinutes}</dt>
            <dd>{settings.maxActiveMinutesPerSession}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.overview.nextSteps}</h2>
        {!openaiConfigured ? (
          <p className="mt-4 text-sm leading-relaxed text-danger">{t.admin.overview.addApiKey}</p>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-muted">{t.admin.overview.ready}</p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/admin/settings">
            <span className="inline-flex rounded-full bg-accent px-4 py-2 text-sm font-medium text-background">
              {t.admin.overview.openSettings}
            </span>
          </Link>
          <Link href="/admin/users">
            <span className="inline-flex rounded-full border border-border px-4 py-2 text-sm">
              {t.admin.overview.manageUsers}
            </span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
