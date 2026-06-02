"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { Alert, Button, Card } from "@/components/ui";
import { t, translateSessionStatus } from "@/lib/i18n";

type ActiveSession = {
  id: string;
  userName: string;
  userEmail: string;
  sourceLanguage: string;
  targetLanguage: string;
  status: string;
  durationSeconds: number;
  clientIp: string | null;
  clientCountry: string | null;
  clientCity: string | null;
  connectedAtAthens: string | null;
  lastHeartbeatAtAthens: string | null;
  createdAtAthens: string | null;
};

function formatLocation(session: ActiveSession) {
  const parts = [session.clientCity, session.clientCountry].filter(Boolean);
  if (parts.length > 0) {
    return parts.join(", ");
  }
  return t.admin.activeSessions.locationUnknown;
}

export function ActiveSessionsPanel() {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stoppingId, setStoppingId] = useState<string | null>(null);
  const [polledAt, setPolledAt] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    const response = await fetch("/api/admin/sessions/active");
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(payload.error ?? t.admin.activeSessions.loadFailed);
      setLoading(false);
      return;
    }

    setSessions(payload.sessions ?? []);
    setPolledAt(payload.polledAt ?? null);
    setError("");
    setLoading(false);
  }, []);

  useEffect(() => {
    startTransition(() => {
      void loadSessions();
    });
    const timer = window.setInterval(() => {
      void loadSessions();
    }, 3000);

    return () => window.clearInterval(timer);
  }, [loadSessions]);

  async function handleStop(sessionId: string) {
    const confirmed = window.confirm(t.admin.activeSessions.stopConfirm);
    if (!confirmed) {
      return;
    }

    setStoppingId(sessionId);
    setError("");

    const response = await fetch(`/api/admin/sessions/${sessionId}/stop`, {
      method: "POST",
    });

    const payload = await response.json().catch(() => ({}));
    setStoppingId(null);

    if (!response.ok) {
      setError(payload.error ?? t.admin.activeSessions.stopFailed);
      return;
    }

    await loadSessions();
  }

  return (
    <Card>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            {t.admin.activeSessions.title}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.admin.activeSessions.description}</p>
        </div>
        <p className="text-xs text-muted">
          {t.admin.activeSessions.live}
          {polledAt ? ` · ${new Date(polledAt).toLocaleTimeString("es-GR", { timeZone: "Europe/Athens" })}` : ""}
        </p>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-muted">{t.admin.activeSessions.loading}</p>
      ) : sessions.length === 0 ? (
        <p className="mt-6 text-sm text-muted">{t.admin.activeSessions.empty}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.user}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.languages}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.status}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.usage.duration}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.activeSessions.ip}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.activeSessions.location}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.activeSessions.connectedAt}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.activeSessions.lastSeen}</th>
                <th className="py-2 pr-4 font-medium" />
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id} className="border-t border-border/60">
                  <td className="py-3 pr-4">
                    <div>{session.userName}</div>
                    <div className="text-xs text-muted">{session.userEmail}</div>
                  </td>
                  <td className="py-3 pr-4">
                    {session.sourceLanguage} → {session.targetLanguage}
                  </td>
                  <td className="py-3 pr-4">{translateSessionStatus(session.status)}</td>
                  <td className="py-3 pr-4 tabular-nums">{session.durationSeconds}s</td>
                  <td className="py-3 pr-4 font-mono text-xs">{session.clientIp ?? "—"}</td>
                  <td className="py-3 pr-4">{formatLocation(session)}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    {session.connectedAtAthens ?? session.createdAtAthens ?? "—"}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    {session.lastHeartbeatAtAthens ?? "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={stoppingId === session.id}
                      onClick={() => handleStop(session.id)}
                    >
                      {stoppingId === session.id
                        ? t.admin.activeSessions.stopping
                        : t.admin.activeSessions.stop}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {error ? (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}
    </Card>
  );
}
