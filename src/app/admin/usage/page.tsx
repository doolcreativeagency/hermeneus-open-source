"use client";

import { startTransition, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { formatUsd } from "@/lib/openai-pricing";
import { t, translateEndReason, translateSessionStatus } from "@/lib/i18n";

type UsageOverview = {
  totalSessions: number;
  totalMinutes: number;
  averageSessionDuration: number;
  outputModeUsage: {
    voiceMinutes: number;
    textMinutes: number;
    voiceTextMinutes: number;
    estimatedCostUsd: number;
  };
  stoppedByUser: number;
  stoppedByLimit: number;
  stoppedByAdmin: number;
  failedSessions: number;
  sessionsByUser: {
    userId: string;
    name: string;
    email: string;
    sessions: number;
    totalMinutes: number;
  }[];
  lastSessions: {
    id: string;
    userName: string;
    userEmail: string;
    targetLanguage: string;
    sourceLanguage: string;
    outputModeLabel: string;
    status: string;
    endReason: string | null;
    durationSeconds: number;
    startedAt: string | null;
    endedAt: string | null;
    createdAt: string;
  }[];
};

export default function AdminUsagePage() {
  const [usage, setUsage] = useState<UsageOverview | null>(null);

  useEffect(() => {
    async function loadUsage() {
      const response = await fetch("/api/admin/usage");
      const payload = await response.json();
      if (response.ok) {
        setUsage(payload);
      }
    }

    startTransition(() => {
      void loadUsage();
    });
  }, []);

  if (!usage) {
    return <p className="text-sm text-muted">{t.admin.usage.loading}</p>;
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">{t.admin.usage.totalSessions}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
            {usage.totalSessions}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t.admin.usage.totalMinutes}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
            {usage.totalMinutes}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t.admin.usage.avgDuration}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
            {usage.averageSessionDuration}
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.settings.allowedOutputModes}</h2>
        <dl className="mt-6 grid gap-4 text-sm md:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted">{t.admin.usage.voiceMinutes}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">
              {usage.outputModeUsage.voiceMinutes}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.textMinutes}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">
              {usage.outputModeUsage.textMinutes}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.voiceTextMinutes}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">
              {usage.outputModeUsage.voiceTextMinutes}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.estimatedCost}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">
              {formatUsd(usage.outputModeUsage.estimatedCostUsd)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.usage.endReasons}</h2>
        <dl className="mt-6 grid gap-4 text-sm md:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted">{t.admin.usage.stoppedByUser}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{usage.stoppedByUser}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.stoppedByLimit}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{usage.stoppedByLimit}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.stoppedByAdmin}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{usage.stoppedByAdmin}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.admin.usage.failed}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{usage.failedSessions}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.usage.byUser}</h2>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.user}</th>
                <th className="py-2 pr-4 font-medium">{t.common.email}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.sessions}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.minutes}</th>
              </tr>
            </thead>
            <tbody>
              {usage.sessionsByUser.map((row) => (
                <tr key={row.userId} className="border-t border-border/60">
                  <td className="py-3 pr-4">{row.name}</td>
                  <td className="py-3 pr-4 text-muted">{row.email}</td>
                  <td className="py-3 pr-4 tabular-nums">{row.sessions}</td>
                  <td className="py-3 pr-4 tabular-nums">{row.totalMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.usage.recent}</h2>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.user}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.languages}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.outputMode}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.status}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.endReason}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.duration}</th>
              </tr>
            </thead>
            <tbody>
              {usage.lastSessions.map((session) => (
                <tr key={session.id} className="border-t border-border/60">
                  <td className="py-3 pr-4">
                    <div>{session.userName}</div>
                    <div className="text-xs text-muted">{session.userEmail}</div>
                  </td>
                  <td className="py-3 pr-4">
                    {session.sourceLanguage} → {session.targetLanguage}
                  </td>
                  <td className="py-3 pr-4">{session.outputModeLabel}</td>
                  <td className="py-3 pr-4">{translateSessionStatus(session.status)}</td>
                  <td className="py-3 pr-4">{translateEndReason(session.endReason)}</td>
                  <td className="py-3 pr-4 tabular-nums">{session.durationSeconds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
