"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Input, Label } from "@/components/ui";
import { t } from "@/lib/i18n";

export default function SetupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function checkSetup() {
      const response = await fetch("/api/setup");
      const payload = await response.json();
      if (!payload.setupRequired) {
        router.replace("/login");
        return;
      }
      setChecking(false);
    }

    void checkSetup();
  }, [router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const response = await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const payload = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      setError(payload.error ?? t.setup.setupFailed);
      return;
    }

    router.push("/admin/settings");
    router.refresh();
  }

  if (checking) {
    return (
      <main className="safe-area flex min-h-full items-center justify-center px-5">
        <p className="text-sm text-muted">{t.setup.preparing}</p>
      </main>
    );
  }

  return (
    <main className="safe-area flex min-h-full items-center justify-center px-5 py-12">
      <Card className="w-full max-w-sm">
        <div className="mb-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
            {t.brand}
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t.setup.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t.setup.description}</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <Label>{t.common.name}</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
          <div>
            <Label>{t.common.email}</Label>
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <Label>{t.common.password}</Label>
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
            />
          </div>
          {error ? <Alert variant="error">{error}</Alert> : null}
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? t.setup.creatingAdmin : t.setup.createAdmin}
          </Button>
        </form>
      </Card>
    </main>
  );
}
