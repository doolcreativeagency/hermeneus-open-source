"use client";

import { FormEvent, startTransition, useEffect, useState } from "react";
import { ActiveSessionsPanel } from "@/components/admin/active-sessions-panel";
import { SettingsTabs, type SettingsTab } from "@/components/admin/settings-tabs";
import { Alert, Button, Card, Input, Label, Select } from "@/components/ui";
import { SUPPORTED_TARGET_LANGUAGES } from "@/lib/languages";
import { t } from "@/lib/i18n";
import { OUTPUT_MODES, type OutputMode } from "@/lib/output-modes";

type AdminSettings = {
  defaultSourceLanguage: string;
  defaultTargetLanguage: string;
  allowedTargetLanguages: string[];
  allowUserLanguageSelection: boolean;
  maxActiveMinutesPerSession: number;
  allowOriginalAudioLocally: boolean;
  showDebugToAdmin: boolean;
  defaultOutputMode: OutputMode;
  allowedOutputModes: OutputMode[];
  openaiConfigured: boolean;
};

const OUTPUT_MODE_OPTIONS: { mode: OutputMode; label: string; hint: string }[] = [
  { mode: "voice", label: t.admin.settings.outputModeVoiceLabel, hint: t.admin.settings.outputModeVoiceHint },
  { mode: "text", label: t.admin.settings.outputModeTextLabel, hint: t.admin.settings.outputModeTextHint },
  {
    mode: "voice_text",
    label: t.admin.settings.outputModeVoiceTextLabel,
    hint: t.admin.settings.outputModeVoiceTextHint,
  },
];

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("config");
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [testing, setTesting] = useState(false);

  async function loadSettings() {
    const response = await fetch("/api/admin/settings");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error ?? t.admin.settings.loadFailed);
      return;
    }
    setSettings(payload);
  }

  useEffect(() => {
    startTransition(() => {
      void loadSettings();
    });
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;

    setError("");
    setMessage("");

    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...settings,
        ...(openaiApiKey ? { openaiApiKey } : {}),
      }),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload.error ?? t.admin.settings.saveFailed);
      return;
    }

    setSettings(payload);
    setOpenaiApiKey("");
    setMessage(t.admin.settings.saved);
    await loadSettings();
  }

  async function handleTestConnection() {
    setTesting(true);
    setError("");
    setMessage("");

    const response = await fetch("/api/admin/settings/test-openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(openaiApiKey ? { openaiApiKey } : {}),
    });

    const payload = await response.json().catch(() => ({}));
    setTesting(false);

    if (!response.ok) {
      setError(payload.error ?? t.admin.settings.testFailed);
      return;
    }

    setMessage(payload.message ?? t.admin.settings.testSuccess);
  }

  function toggleLanguage(code: string) {
    if (!settings) return;
    const selected = new Set(settings.allowedTargetLanguages);
    if (selected.has(code)) {
      selected.delete(code);
    } else {
      selected.add(code);
    }
    setSettings({
      ...settings,
      allowedTargetLanguages: [...selected],
    });
  }

  function toggleOutputMode(mode: OutputMode) {
    if (!settings) return;
    const selected = new Set(settings.allowedOutputModes);
    if (selected.has(mode)) {
      if (selected.size <= 1) {
        return;
      }
      selected.delete(mode);
    } else {
      selected.add(mode);
    }
    const allowedOutputModes = OUTPUT_MODES.filter((item) => selected.has(item));
    const defaultOutputMode = allowedOutputModes.includes(settings.defaultOutputMode)
      ? settings.defaultOutputMode
      : allowedOutputModes[0];
    setSettings({ ...settings, allowedOutputModes, defaultOutputMode });
  }

  return (
    <div className="grid gap-6">
      <SettingsTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "sessions" ? <ActiveSessionsPanel /> : null}

      {activeTab !== "config" ? null : !settings ? (
        <p className="text-sm text-muted">{t.common.loading}</p>
      ) : (
        <>
      {!settings.openaiConfigured ? (
        <Alert variant="error">{t.admin.settings.missingKey}</Alert>
      ) : null}

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.settings.title}</h2>
        <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
          <div>
            <Label>{t.admin.settings.apiKey}</Label>
            <Input
              type="password"
              placeholder={settings.openaiConfigured ? "••••••••••••••••" : "sk-..."}
              value={openaiApiKey}
              onChange={(event) => setOpenaiApiKey(event.target.value)}
            />
            <p className="mt-2 text-xs text-muted">{t.admin.settings.apiKeyHint}</p>
          </div>
          <Button type="button" variant="secondary" disabled={testing} onClick={handleTestConnection}>
            {testing ? t.admin.settings.testing : t.admin.settings.testConnection}
          </Button>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>{t.admin.settings.defaultSource}</Label>
              <Select
                value={settings.defaultSourceLanguage}
                onChange={(event) =>
                  setSettings({ ...settings, defaultSourceLanguage: event.target.value })
                }
              >
                <option value="auto">{t.admin.settings.autoDetect}</option>
              </Select>
            </div>
            <div>
              <Label>{t.admin.settings.defaultTarget}</Label>
              <Select
                value={settings.defaultTargetLanguage}
                onChange={(event) =>
                  setSettings({ ...settings, defaultTargetLanguage: event.target.value })
                }
              >
                {SUPPORTED_TARGET_LANGUAGES.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>{t.admin.settings.allowedTargets}</Label>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
              {SUPPORTED_TARGET_LANGUAGES.map((language) => (
                <label
                  key={language.code}
                  className="flex items-center gap-2 rounded-xl border border-border/60 px-3 py-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={settings.allowedTargetLanguages.includes(language.code)}
                    onChange={() => toggleLanguage(language.code)}
                    className="accent-foreground"
                  />
                  {language.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label>{t.admin.settings.allowedOutputModes}</Label>
            <div className="mt-3 grid gap-2">
              {OUTPUT_MODE_OPTIONS.map((option) => (
                <label
                  key={option.mode}
                  className="flex items-start gap-3 rounded-xl border border-border/60 px-3 py-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={settings.allowedOutputModes.includes(option.mode)}
                    onChange={() => toggleOutputMode(option.mode)}
                    className="mt-1 accent-foreground"
                  />
                  <span>
                    <span className="font-medium">{option.label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{option.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label>{t.admin.settings.defaultOutputMode}</Label>
            <Select
              value={settings.defaultOutputMode}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  defaultOutputMode: event.target.value as OutputMode,
                })
              }
            >
              {settings.allowedOutputModes.map((mode) => {
                const option = OUTPUT_MODE_OPTIONS.find((item) => item.mode === mode);
                return (
                  <option key={mode} value={mode}>
                    {option?.label ?? mode}
                  </option>
                );
              })}
            </Select>
          </div>

          <div>
            <Label>{t.admin.settings.maxMinutes}</Label>
            <Input
              type="number"
              min={1}
              max={480}
              value={settings.maxActiveMinutesPerSession}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  maxActiveMinutesPerSession: Number(event.target.value),
                })
              }
            />
          </div>

          <label className="flex items-center justify-between gap-4 border-t border-border/60 pt-4 text-sm">
            <span>{t.admin.settings.allowUserLanguage}</span>
            <input
              type="checkbox"
              checked={settings.allowUserLanguageSelection}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  allowUserLanguageSelection: event.target.checked,
                })
              }
              className="accent-foreground"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>{t.admin.settings.allowMuteOriginal}</span>
            <input
              type="checkbox"
              checked={settings.allowOriginalAudioLocally}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  allowOriginalAudioLocally: event.target.checked,
                })
              }
              className="accent-foreground"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>{t.admin.settings.showDebug}</span>
            <input
              type="checkbox"
              checked={settings.showDebugToAdmin}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  showDebugToAdmin: event.target.checked,
                })
              }
              className="accent-foreground"
            />
          </label>

          <Button type="submit">{t.admin.settings.saveSettings}</Button>
        </form>

        {message ? <Alert variant="success">{message}</Alert> : null}
        {error ? <Alert variant="error">{error}</Alert> : null}
      </Card>
        </>
      )}
    </div>
  );
}
