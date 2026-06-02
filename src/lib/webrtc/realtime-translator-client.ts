import { t } from "@/lib/i18n";
import type { OutputMode } from "@/lib/output-modes";
import { modeNeedsText } from "@/lib/output-modes";
import { MicrophoneStreamManager } from "@/lib/webrtc/microphone-stream";
import {
  EMPTY_TRANSLATED_TEXT,
  type TranslatedTextUpdate,
} from "@/lib/webrtc/translated-text";
import {
  isWebRtcSupported,
  TranslationWebRtcClient,
  type ConnectionState,
  warmTranslationSession,
} from "@/lib/webrtc/translation-client";

export type { ConnectionState };
export type TranscriptUpdate = TranslatedTextUpdate;
export const EMPTY_TRANSCRIPT = EMPTY_TRANSLATED_TEXT;

export type RealtimeStartOptions = {
  outputMode: OutputMode;
  targetLanguage: string;
  inputDeviceId?: string;
  outputDeviceId?: string;
  inputVolume?: number;
};

export class RealtimeTranslatorClient {
  private mic = new MicrophoneStreamManager();
  private translation: TranslationWebRtcClient | null = null;
  private onStateChange: (state: ConnectionState) => void;
  private onRemainingSeconds: (seconds: number) => void;
  private onDebugEvent: (event: unknown) => void;
  private onLimitReached: () => void;
  private onWarning: () => void;
  private onAdminStopped: () => void;
  private onTranscript: (update: TranscriptUpdate) => void;

  constructor(options: {
    onStateChange: (state: ConnectionState) => void;
    onRemainingSeconds: (seconds: number) => void;
    onDebugEvent?: (event: unknown) => void;
    onLimitReached: () => void;
    onWarning?: () => void;
    onAdminStopped?: () => void;
    onTranscript?: (update: TranscriptUpdate) => void;
  }) {
    this.onStateChange = options.onStateChange;
    this.onRemainingSeconds = options.onRemainingSeconds;
    this.onDebugEvent = options.onDebugEvent ?? (() => undefined);
    this.onLimitReached = options.onLimitReached;
    this.onWarning = options.onWarning ?? (() => undefined);
    this.onAdminStopped = options.onAdminStopped ?? (() => undefined);
    this.onTranscript = options.onTranscript ?? (() => undefined);
  }

  getSessionId() {
    return this.translation?.getSessionId() ?? null;
  }

  isPaused() {
    return this.translation?.isPaused() ?? false;
  }

  async prepareMicrophone(deviceId?: string) {
    try {
      await this.mic.acquire(deviceId);
      return true;
    } catch {
      return false;
    }
  }

  releasePreparedMicrophone() {
    this.mic.release();
  }

  static async warmTranslation(targetLanguage: string) {
    return warmTranslationSession(targetLanguage);
  }

  async start(options: RealtimeStartOptions) {
    if (!isWebRtcSupported()) {
      this.onStateChange("unsupported");
      throw new Error(t.translator.errors.webrtcUnsupported);
    }

    let sharedStream = this.mic.transferStream();
    if (!sharedStream) {
      try {
        sharedStream = await this.mic.acquire(options.inputDeviceId);
      } catch (error) {
        this.onStateChange("permission_denied");
        throw error;
      }
    }

    const needsText = modeNeedsText(options.outputMode);

    this.translation = new TranslationWebRtcClient({
      onStateChange: (state) => this.onStateChange(state),
      onRemainingSeconds: (seconds) => this.onRemainingSeconds(seconds),
      onDebugEvent: this.onDebugEvent,
      onTranslatedText: needsText ? this.onTranscript : undefined,
      onLimitReached: () => this.onLimitReached(),
      onWarning: () => this.onWarning(),
      onAdminStopped: () => this.onAdminStopped(),
    });

    await this.translation.start(options.targetLanguage, {
      outputMode: options.outputMode,
      textOnly: options.outputMode === "text",
      sharedStream,
      inputDeviceId: options.inputDeviceId,
      outputDeviceId: options.outputDeviceId,
      inputVolume: options.inputVolume,
    });
  }

  pause() {
    this.translation?.pause();
  }

  resume() {
    this.translation?.resume();
  }

  setOutputVolume(volume: number) {
    this.translation?.setOutputVolume(volume);
  }

  setInputVolume(volume: number) {
    this.translation?.setInputVolume(volume);
  }

  async setOutputDevice(deviceId: string) {
    await this.translation?.setOutputDevice(deviceId);
  }

  setMicMuted(muted: boolean) {
    this.translation?.setMicMuted(muted);
  }

  setTranslationMuted(muted: boolean) {
    this.translation?.setTranslationMuted(muted);
  }

  async stop(
    endReason:
      | "user_stopped"
      | "time_limit_reached"
      | "connection_failed"
      | "permission_denied"
      | "server_error"
      | "admin_stopped" = "user_stopped",
  ) {
    if (this.translation) {
      await this.translation.stop(endReason);
    }

    this.translation = null;
    this.mic.release();
    this.onStateChange("session_ended");
  }
}
