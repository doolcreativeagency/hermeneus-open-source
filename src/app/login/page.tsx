"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Input, Label } from "@/components/ui";
import { t } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function checkSetup() {
      const response = await fetch("/api/setup");
      const payload = await response.json();
      if (payload.setupRequired) {
        router.replace("/setup");
      }
    }

    void checkSetup();
  }, [router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const payload = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      setError(payload.error ?? t.auth.loginFailed);
      return;
    }

    router.push(payload.user?.role === "admin" ? "/admin" : "/translator");
    router.refresh();
  }

  return (
    <main className="safe-area flex min-h-full items-center justify-center px-5 py-12">
      <Card className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
            {t.brand}
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t.auth.signIn}</h1>
          <p className="mt-2 text-sm text-muted">{t.auth.tagline}</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <Label>{t.common.email}</Label>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <Label>{t.common.password}</Label>
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {error ? <Alert variant="error">{error}</Alert> : null}
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? t.auth.signingIn : t.auth.signIn}
          </Button>
        </form>
      </Card>
    </main>
  );
}
