"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Alert, Card, Label, Select } from "@/components/ui";
import { LogoutButton } from "@/components/logout-button";
import { AudioControls } from "@/components/translator/audio-controls";
import { OutputModeSelector } from "@/components/translator/output-mode-selector";
import { TranscriptPanel } from "@/components/translator/transcript-panel";
import { t } from "@/lib/i18n";
import { modeNeedsVoice, type OutputMode } from "@/lib/output-modes";
import {
  EMPTY_TRANSCRIPT,
  RealtimeTranslatorClient,
  type ConnectionState,
  type TranscriptUpdate,
} from "@/lib/webrtc/realtime-translator-client";
import { isWebRtcSupported } from "@/lib/webrtc/translation-client";

type PublicSettings = {
  defaultTargetLanguage: string;
  defaultOutputMode: OutputMode;
  allowedOutputModes: OutputMode[];
  allowUserLanguageSelection: boolean;
  maxActiveMinutesPerSession: number;
  allowOriginalAudioLocally: boolean;
  openaiConfigured: boolean;
  showDebug: boolean;
  languages: { code: string; label: string }[];
};

function formatRemaining(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export default function TranslatorPage() {
  const clientRef = useRef<RealtimeTranslatorClient | null>(null);
  const prepClientRef = useRef<RealtimeTranslatorClient | null>(null);
  const warmTimerRef = useRef<number | null>(null);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [targetLanguage, setTargetLanguage] = useState("");
  const [outputMode, setOutputMode] = useState<OutputMode>("voice");
  const [transcript, setTranscript] = useState<TranscriptUpdate>(EMPTY_TRANSCRIPT);
  const [connectionState, setConnectionState] = useState<ConnectionState>("ready");
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [maxSeconds, setMaxSeconds] = useState(0);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [inputDeviceId, setInputDeviceId] = useState("");
  const [outputDeviceId, setOutputDeviceId] = useState("");
  const [inputVolume, setInputVolume] = useState(1);
  const [outputVolume, setOutputVolume] = useState(1);
  const [micMuted, setMicMuted] = useState(false);
  const [translationMuted, setTranslationMuted] = useState(false);
  const [debugEvents, setDebugEvents] = useState<string[]>([]);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [micReady, setMicReady] = useState(false);

  const scheduleWarm = useCallback((language: string) => {
    if (!language || !settings?.openaiConfigured) {
      return;
    }

    if (warmTimerRef.current) {
      window.clearTimeout(warmTimerRef.current);
    }

    warmTimerRef.current = window.setTimeout(() => {
      void RealtimeTranslatorClient.warmTranslation(language);
    }, 300);
  }, [settings?.openaiConfigured]);

  useEffect(() => {
    async function loadMe() {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const payload = await response.json();
        setIsAdmin(payload.user?.role === "admin");
      }
    }

    void loadMe();
  }, []);

  useEffect(() => {
    async function loadSettings() {
      const response = await fetch("/api/settings/public");
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? t.translator.loadSettingsFailed);
        setLoadingSettings(false);
        return;
      }

      setSettings(payload);
      setTargetLanguage(payload.defaultTargetLanguage);
      setOutputMode(payload.defaultOutputMode);
      setRemainingSeconds(payload.maxActiveMinutesPerSession * 60);
      setMaxSeconds(payload.maxActiveMinutesPerSession * 60);
      setLoadingSettings(false);
    }

    void loadSettings();
  }, []);

  useEffect(() => {
    if (!targetLanguage || !settings?.openaiConfigured || isActive) {
      return;
    }
    if (!modeNeedsVoice(outputMode)) {
      return;
    }
    scheduleWarm(targetLanguage);
    return () => {
      if (warmTimerRef.current) {
        window.clearTimeout(warmTimerRef.current);
      }
    };
  }, [targetLanguage, outputMode, settings?.openaiConfigured, isActive, scheduleWarm]);

  const ensurePrepClient = useCallback(() => {
    if (!prepClientRef.current) {
      prepClientRef.current = new RealtimeTranslatorClient({
        onStateChange: () => undefined,
        onRemainingSeconds: () => undefined,
        onLimitReached: () => undefined,
      });
    }
    return prepClientRef.current;
  }, []);

  const prepareMic = useCallback(async (deviceId?: string) => {
    if (!isWebRtcSupported()) {
      return;
    }

    const ok = await ensurePrepClient().prepareMicrophone(deviceId || inputDeviceId || undefined);
    setMicReady(ok);
  }, [ensurePrepClient, inputDeviceId]);

  useEffect(() => {
    if (!loadingSettings && settings?.openaiConfigured && isWebRtcSupported()) {
      void prepareMic();
    }
  }, [loadingSettings, settings?.openaiConfigured, prepareMic]);

  useEffect(() => {
    if (!isActive && inputDeviceId) {
      void prepareMic(inputDeviceId);
    }
  }, [inputDeviceId, isActive, prepareMic]);

  const statusLabel = useMemo(
    () => t.translator.states[connectionState],
    [connectionState],
  );

  const activeStates: ConnectionState[] = [
    "connecting",
    "listening",
    "translating",
    "reconnecting",
    "paused",
  ];

  const showTranscript = outputMode === "text" || outputMode === "voice_text";
  const showVoiceOutput = modeNeedsVoice(outputMode);
  const showVoiceTextBanner = isActive && outputMode === "voice_text";

  async function handleStart() {
    setError("");
    setWarning("");
    setIsStarting(true);

    if (!settings?.openaiConfigured) {
      setConnectionState("openai_not_configured");
      setIsStarting(false);
      return;
    }

    if (!isWebRtcSupported()) {
      setConnectionState("unsupported");
      setIsStarting(false);
      return;
    }

    setTranscript(EMPTY_TRANSCRIPT);

    const client = new RealtimeTranslatorClient({
      onStateChange: (state) => {
        setConnectionState(state);
        setIsActive(activeStates.includes(state));
        setIsPaused(state === "paused");
      },
      onRemainingSeconds: setRemainingSeconds,
      onLimitReached: () => {
        setIsActive(false);
        setIsPaused(false);
        setError(t.translator.limitReached);
      },
      onWarning: () => {
        setWarning(t.translator.warning60s);
      },
      onAdminStopped: () => {
        setIsActive(false);
        setIsPaused(false);
        setError(t.translator.adminStopped);
      },
      onTranscript: setTranscript,
      onDebugEvent: (event) => {
        if (!settings.showDebug) {
          return;
        }
        setDebugEvents((current) => [
          JSON.stringify(event),
          ...current.slice(0, 19),
        ]);
      },
    });

    await ensurePrepClient().prepareMicrophone(inputDeviceId || undefined);
    clientRef.current = client;

    try {
      await client.start({
        outputMode,
        targetLanguage,
        inputDeviceId: inputDeviceId || undefined,
        outputDeviceId: outputDeviceId || undefined,
        inputVolume,
      });
      if (showVoiceOutput) {
        client.setOutputVolume(outputVolume);
        client.setTranslationMuted(translationMuted);
        if (outputDeviceId) {
          await client.setOutputDevice(outputDeviceId);
        }
      }
      client.setInputVolume(inputVolume);
      client.setMicMuted(micMuted);
      setMaxSeconds(settings.maxActiveMinutesPerSession * 60);
      setIsActive(true);
      setIsPaused(false);
    } catch (startError) {
      setIsActive(false);
      setIsPaused(false);
      if (startError instanceof Error && startError.message) {
        setError(startError.message);
      }
    } finally {
      setIsStarting(false);
      void prepareMic(inputDeviceId || undefined);
    }
  }

  async function handleStop() {
    await clientRef.current?.stop("user_stopped");
    clientRef.current = null;
    setIsActive(false);
    setIsPaused(false);
    if (settings) {
      setRemainingSeconds(settings.maxActiveMinutesPerSession * 60);
    }
    scheduleWarm(targetLanguage);
    void prepareMic(inputDeviceId || undefined);
  }

  function handlePauseResume() {
    if (!clientRef.current) {
      return;
    }

    if (isPaused) {
      clientRef.current.resume();
      setIsPaused(false);
    } else {
      clientRef.current.pause();
      setIsPaused(true);
    }
  }

  useEffect(() => {
    clientRef.current?.setOutputVolume(outputVolume);
  }, [outputVolume]);

  useEffect(() => {
    clientRef.current?.setInputVolume(inputVolume);
  }, [inputVolume]);

  useEffect(() => {
    clientRef.current?.setMicMuted(micMuted);
  }, [micMuted]);

  useEffect(() => {
    clientRef.current?.setTranslationMuted(translationMuted);
  }, [translationMuted]);

  useEffect(() => {
    if (outputDeviceId && clientRef.current) {
      void clientRef.current.setOutputDevice(outputDeviceId);
    }
  }, [outputDeviceId]);

  if (loadingSettings) {
    return (
      <main className="safe-area flex min-h-full items-center justify-center px-5">
        <p className="text-sm text-muted">{t.translator.loading}</p>
      </main>
    );
  }

  const canStart =
    settings?.openaiConfigured &&
    connectionState !== "unsupported" &&
    connectionState !== "openai_not_configured" &&
    !isStarting;

  return (
    <main className="safe-area mx-auto flex min-h-full w-full max-w-md flex-col px-5 py-8">
      <header className="mb-10 flex items-start justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
            {t.brand}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t.translator.title}</h1>
        </div>
        <LogoutButton />
      </header>

      <Card className="flex flex-1 flex-col gap-8">
        {settings?.allowUserLanguageSelection ? (
          <div>
            <Label>{t.translator.targetLanguage}</Label>
            <Select
              value={targetLanguage}
              disabled={isActive}
              onChange={(event) => setTargetLanguage(event.target.value)}
            >
              {settings.languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.label}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted">{t.translator.targetLanguageLocked}</p>
        )}

        {settings ? (
          <OutputModeSelector
            value={outputMode}
            allowed={settings.allowedOutputModes}
            disabled={isActive}
            onChange={setOutputMode}
          />
        ) : null}

        <AudioControls
          disabled={isActive}
          hideOutput={!showVoiceOutput}
          inputDeviceId={inputDeviceId}
          outputDeviceId={outputDeviceId}
          inputVolume={inputVolume}
          outputVolume={outputVolume}
          micMuted={micMuted}
          translationMuted={translationMuted}
          onInputDeviceChange={setInputDeviceId}
          onOutputDeviceChange={setOutputDeviceId}
          onInputVolumeChange={setInputVolume}
          onOutputVolumeChange={setOutputVolume}
          onMicMutedChange={setMicMuted}
          onTranslationMutedChange={setTranslationMuted}
          onDevicesReady={() => {
            void prepareMic(inputDeviceId || undefined);
          }}
        />

        {!micReady && !isActive ? (
          <p className="text-xs text-muted">{t.translator.micBlocked}</p>
        ) : null}

        {showTranscript ? <TranscriptPanel transcript={transcript} /> : null}

        {showVoiceTextBanner ? (
          <p className="text-center text-xs text-muted">{t.translator.voiceTextActive}</p>
        ) : null}

        <div className="flex flex-col items-center gap-5 py-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label={isActive ? t.translator.stop : t.translator.start}
              disabled={!canStart && !isActive}
              onClick={isActive ? handleStop : handleStart}
              className={`flex h-28 w-28 items-center justify-center rounded-full text-base font-semibold tracking-tight transition ${
                isActive
                  ? "border border-danger/30 bg-danger/10 text-danger"
                  : "bg-accent text-background"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {isStarting
                ? t.translator.preparing
                : isActive
                  ? t.translator.stop
                  : t.translator.start}
            </button>

            {isActive ? (
              <button
                type="button"
                aria-label={isPaused ? t.translator.resume : t.translator.pause}
                onClick={handlePauseResume}
                className="flex h-20 w-20 items-center justify-center rounded-full border border-border/80 bg-surface text-sm font-medium"
              >
                {isPaused ? t.translator.resume : t.translator.pause}
              </button>
            ) : null}
          </div>

          <div className="text-center">
            <p className="text-[12px] uppercase tracking-wider text-muted">{t.translator.status}</p>
            <p className="mt-1 text-lg font-medium tracking-tight">{statusLabel}</p>
          </div>

          <div className="text-center">
            <p className="text-[12px] uppercase tracking-wider text-muted">
              {t.translator.remainingTime}
            </p>
            <p className="mt-1 font-mono text-xl tabular-nums tracking-tight">
              {formatRemaining(remainingSeconds)}
              <span className="text-muted"> / {formatRemaining(maxSeconds)}</span>
            </p>
          </div>
        </div>

        {warning ? <Alert variant="info">{warning}</Alert> : null}
        {error ? <Alert variant="error">{error}</Alert> : null}

        {connectionState === "permission_denied" ? (
          <Alert variant="error">{t.translator.micBlocked}</Alert>
        ) : null}

        {!settings?.openaiConfigured ? (
          <Alert variant="error">{t.translator.notConfigured}</Alert>
        ) : null}

        {connectionState === "unsupported" ? (
          <Alert variant="error">{t.translator.browserUnsupported}</Alert>
        ) : null}

        {settings?.showDebug ? (
          <div className="rounded-xl border border-border/60 p-3">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">
              {t.translator.debugEvents}
            </p>
            <pre className="max-h-40 overflow-auto text-xs whitespace-pre-wrap text-muted">
              {debugEvents.join("\n") || t.translator.noEvents}
            </pre>
          </div>
        ) : null}
      </Card>

      {isAdmin ? (
        <div className="mt-8 text-center">
          <Link href="/admin" className="text-sm text-muted underline-offset-4 hover:underline">
            {t.translator.adminPanel}
          </Link>
        </div>
      ) : null}
    </main>
  );
}
