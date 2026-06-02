import { t } from "@/lib/i18n";
import { modeNeedsText, type OutputMode } from "@/lib/output-modes";
import {
  applyAudioOutputDevice,
  getMicrophoneStream,
} from "@/lib/webrtc/audio-devices";
import type { TranslatedTextUpdate } from "@/lib/webrtc/translated-text";
import {
  getRemainingSeconds,
  isSessionLimitReached,
  shouldWarnRemainingSeconds,
} from "@/lib/session-limit";

export type ConnectionState =
  | "ready"
  | "connecting"
  | "listening"
  | "translating"
  | "paused"
  | "reconnecting"
  | "session_ended"
  | "permission_denied"
  | "openai_not_configured"
  | "usage_limit_reached"
  | "unsupported"
  | "error";

export type TranslationSessionResponse = {
  sessionId: string;
  clientSecret: string;
  outputMode?: OutputMode;
  maxActiveSeconds: number;
  allowOriginalAudioLocally: boolean;
  targetLanguage: string;
  warmed?: boolean;
};

export type StartOptions = {
  inputDeviceId?: string;
  outputDeviceId?: string;
  inputVolume?: number;
  outputMode?: OutputMode;
  textOnly?: boolean;
  preloadedSession?: TranslationSessionResponse;
  sharedStream?: MediaStream;
  disableHeartbeat?: boolean;
};

export type { TranslatedTextUpdate };

const OPENAI_TRANSLATION_CALLS_URL =
  "https://api.openai.com/v1/realtime/translations/calls";
const TRANSLATED_TEXT_EMIT_INTERVAL_MS = 140;

export function isWebRtcSupported() {
  return (
    typeof window !== "undefined" &&
    typeof RTCPeerConnection !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

export async function warmTranslationSession(targetLanguage: string) {
  const response = await fetch("/api/realtime/translation/warm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetLanguage }),
  });

  return response.ok;
}

export class TranslationWebRtcClient {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private ownsLocalStream = true;
  private preparedStream: MediaStream | null = null;
  private disableHeartbeat = false;
  private sendStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private inputGain: GainNode | null = null;
  private remoteAudio: HTMLAudioElement | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private sessionId: string | null = null;
  private heartbeatTimer: number | null = null;
  private activeSeconds = 0;
  private activeTimerStarted = false;
  private maxActiveSeconds = 0;
  private warningShown = false;
  private paused = false;
  private outputDeviceId = "";
  private inputVolume = 1;
  private textOnly = false;
  private translatedPartial = "";
  private translatedFinals: string[] = [];
  private translatedTextEmitTimer: number | null = null;
  private onStateChange: (state: ConnectionState) => void;
  private onRemainingSeconds: (seconds: number) => void;
  private onDebugEvent: (event: unknown) => void;
  private onTranslatedText: (update: TranslatedTextUpdate) => void;
  private onLimitReached: () => void;
  private onWarning: () => void;
  private onAdminStopped: () => void;

  constructor(options: {
    onStateChange: (state: ConnectionState) => void;
    onRemainingSeconds: (seconds: number) => void;
    onDebugEvent?: (event: unknown) => void;
    onTranslatedText?: (update: TranslatedTextUpdate) => void;
    onLimitReached: () => void;
    onWarning?: () => void;
    onAdminStopped?: () => void;
  }) {
    this.onStateChange = options.onStateChange;
    this.onRemainingSeconds = options.onRemainingSeconds;
    this.onDebugEvent = options.onDebugEvent ?? (() => undefined);
    this.onTranslatedText = options.onTranslatedText ?? (() => undefined);
    this.onLimitReached = options.onLimitReached;
    this.onWarning = options.onWarning ?? (() => undefined);
    this.onAdminStopped = options.onAdminStopped ?? (() => undefined);
  }

  getSessionId() {
    return this.sessionId;
  }

  getActiveSeconds() {
    return this.activeSeconds;
  }

  isPaused() {
    return this.paused;
  }

  async prepareMicrophone(inputDeviceId?: string) {
    this.releasePreparedMicrophone();
    try {
      this.preparedStream = await getMicrophoneStream(inputDeviceId);
      return true;
    } catch {
      return false;
    }
  }

  releasePreparedMicrophone() {
    this.preparedStream?.getTracks().forEach((track) => track.stop());
    this.preparedStream = null;
  }

  adoptPreparedStreamFrom(source: TranslationWebRtcClient) {
    const stream = source.releasePreparedStreamForTransfer();
    if (stream) {
      this.releasePreparedMicrophone();
      this.preparedStream = stream;
    }
  }

  private releasePreparedStreamForTransfer() {
    const stream = this.preparedStream;
    this.preparedStream = null;
    return stream;
  }

  isPeerActive() {
    const state = this.peerConnection?.connectionState;
    return state === "connected" || state === "connecting";
  }

  isMicActive() {
    return (
      this.localStream?.getAudioTracks().some((track) => track.enabled && track.readyState === "live") ??
      false
    );
  }

  async start(targetLanguage: string, options: StartOptions = {}) {
    if (!isWebRtcSupported()) {
      this.onStateChange("unsupported");
      throw new Error(t.translator.errors.webrtcUnsupported);
    }

    this.outputDeviceId = options.outputDeviceId ?? "";
    this.inputVolume = options.inputVolume ?? 1;
    this.disableHeartbeat = options.disableHeartbeat ?? false;
    const outputMode = options.outputMode ?? "voice";
    this.textOnly = options.textOnly ?? outputMode === "text";
    this.translatedPartial = "";
    this.translatedFinals = [];
    this.paused = false;
    this.onStateChange("connecting");

    let localStream: MediaStream;
    let session: TranslationSessionResponse;

    if (options.preloadedSession && options.sharedStream) {
      localStream = options.sharedStream;
      this.ownsLocalStream = false;
      session = options.preloadedSession;
    } else {
      const micPromise = options.sharedStream
        ? Promise.resolve(options.sharedStream)
        : this.acquireLocalStream(options.inputDeviceId);

      const sessionPromise = options.preloadedSession
        ? Promise.resolve({
            ok: true,
            json: async () => options.preloadedSession,
          } as Response)
        : fetch("/api/realtime/translation/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetLanguage,
              outputMode,
            }),
          });

      try {
        localStream = await micPromise;
        if (options.sharedStream) {
          this.ownsLocalStream = false;
        }
      } catch (error) {
        if (!options.preloadedSession) {
          await sessionPromise.catch(() => undefined);
        }
        await this.notifyEnd("permission_denied", 0);
        this.onStateChange("permission_denied");
        throw error;
      }

      const sessionResponse = await sessionPromise;
      const sessionPayload = await sessionResponse.json().catch(() => ({}));

      if (!sessionResponse.ok) {
        if (this.ownsLocalStream) {
          this.teardownLocalAudio();
        }
        if (sessionPayload.code === "openai_not_configured") {
          this.onStateChange("openai_not_configured");
        } else {
          this.onStateChange("error");
        }
        throw new Error(sessionPayload.error ?? t.translator.errors.sessionFailed);
      }

      session = sessionPayload as TranslationSessionResponse;
    }
    this.sessionId = session.sessionId;
    this.maxActiveSeconds = session.maxActiveSeconds;
    this.onRemainingSeconds(session.maxActiveSeconds);

    this.localStream = localStream;
    this.buildSendStream();

    this.peerConnection = new RTCPeerConnection({
      iceCandidatePoolSize: 4,
    });
    this.dataChannel = this.peerConnection.createDataChannel("oai-events");

    this.dataChannel.addEventListener("message", (message) => {
      try {
        const event = JSON.parse(message.data as string) as Record<string, unknown>;
        this.onDebugEvent(event);
        if (modeNeedsText(outputMode)) {
          this.handleTranslatedTextEvent(event);
        }
      } catch {
        // Ignore malformed debug events.
      }
    });

    this.peerConnection.onconnectionstatechange = () => {
      if (this.paused) {
        return;
      }
      const state = this.peerConnection?.connectionState;
      if (state === "connected") {
        this.onStateChange("translating");
      } else if (state === "disconnected" || state === "failed") {
        this.onStateChange("reconnecting");
      }
    };

    this.peerConnection.ontrack = (event) => {
      if (this.textOnly) {
        event.streams[0]?.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
        if (!this.paused) {
          this.onStateChange("translating");
        }
        return;
      }

      if (!this.remoteAudio) {
        this.remoteAudio = document.createElement("audio");
        this.remoteAudio.autoplay = true;
        this.remoteAudio.setAttribute("playsinline", "true");
      }
      this.remoteAudio.srcObject = event.streams[0] ?? null;
      void this.applyOutputRouting();
      void this.remoteAudio.play().catch(() => undefined);
      if (!this.paused) {
        this.onStateChange("translating");
      }
    };

    const streamForPeer = this.sendStream ?? this.localStream;
    for (const track of streamForPeer.getAudioTracks()) {
      this.peerConnection.addTrack(track, streamForPeer);
    }

    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    const sdpResponse = await fetch(OPENAI_TRANSLATION_CALLS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.clientSecret}`,
        "Content-Type": "application/sdp",
      },
      body: offer.sdp,
    });

    if (!sdpResponse.ok) {
      await this.notifyEnd("connection_failed", 0);
      this.onStateChange("error");
      throw new Error(t.translator.errors.webrtcFailed);
    }

    const answerSdp = await sdpResponse.text();
    await this.peerConnection.setRemoteDescription({ type: "answer", sdp: answerSdp });

    this.onStateChange(this.textOnly ? "translating" : "listening");
    if (!this.disableHeartbeat) {
      this.startActiveTracking();
    }
  }

  private handleTranslatedTextEvent(event: Record<string, unknown>) {
    const type = event.type;

    if (type === "session.output_transcript.delta") {
      const delta = typeof event.delta === "string" ? event.delta : "";
      if (delta) {
        this.translatedPartial += delta;
        this.scheduleTranslatedTextEmit();
      }
      return;
    }

    if (
      type === "session.output_transcript.completed" ||
      type === "session.output_transcript.done"
    ) {
      const transcript =
        typeof event.transcript === "string"
          ? event.transcript.trim()
          : this.translatedPartial.trim();
      this.translatedPartial = "";
      if (transcript) {
        this.translatedFinals.push(transcript);
      }
      this.flushTranslatedText();
    }
  }

  private scheduleTranslatedTextEmit() {
    if (this.translatedTextEmitTimer) {
      return;
    }

    this.translatedTextEmitTimer = window.setTimeout(() => {
      this.translatedTextEmitTimer = null;
      this.emitTranslatedText();
    }, TRANSLATED_TEXT_EMIT_INTERVAL_MS);
  }

  private flushTranslatedText() {
    if (this.translatedTextEmitTimer) {
      window.clearTimeout(this.translatedTextEmitTimer);
      this.translatedTextEmitTimer = null;
    }

    this.emitTranslatedText();
  }

  private emitTranslatedText() {
    this.onTranslatedText({
      partial: this.translatedPartial,
      finals: [...this.translatedFinals],
    });
  }

  async runHeartbeatTick() {
    await this.tickActive();
  }

  private async acquireLocalStream(inputDeviceId?: string) {
    if (this.preparedStream) {
      const stream = this.preparedStream;
      this.preparedStream = null;
      return stream;
    }

    return getMicrophoneStream(inputDeviceId);
  }

  private buildSendStream() {
    if (!this.localStream) {
      return;
    }

    this.teardownInputProcessing();

    const AudioContextCtor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextCtor) {
      this.sendStream = this.localStream;
      return;
    }

    this.audioContext = new AudioContextCtor();
    const source = this.audioContext.createMediaStreamSource(this.localStream);
    this.inputGain = this.audioContext.createGain();
    this.inputGain.gain.value = this.inputVolume;
    const destination = this.audioContext.createMediaStreamDestination();
    source.connect(this.inputGain);
    this.inputGain.connect(destination);
    this.sendStream = destination.stream;
  }

  private teardownInputProcessing() {
    this.sendStream = null;
    this.inputGain = null;
    if (this.audioContext) {
      void this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }
  }

  private teardownLocalAudio() {
    if (this.ownsLocalStream) {
      this.localStream?.getTracks().forEach((track) => track.stop());
    }
    this.localStream = null;
    this.ownsLocalStream = true;
    this.teardownInputProcessing();
  }

  pause() {
    if (!this.sessionId || this.paused) {
      return;
    }

    this.paused = true;
    this.localStream?.getAudioTracks().forEach((track) => {
      track.enabled = false;
    });
    this.sendStream?.getAudioTracks().forEach((track) => {
      track.enabled = false;
    });
    if (this.remoteAudio) {
      this.remoteAudio.pause();
    }
    this.onStateChange("paused");
  }

  resume() {
    if (!this.sessionId || !this.paused) {
      return;
    }

    this.paused = false;
    this.localStream?.getAudioTracks().forEach((track) => {
      track.enabled = true;
    });
    this.sendStream?.getAudioTracks().forEach((track) => {
      track.enabled = true;
    });
    void this.remoteAudio?.play().catch(() => undefined);

    const peerState = this.peerConnection?.connectionState;
    if (peerState === "connected") {
      this.onStateChange("translating");
    } else if (!this.textOnly) {
      this.onStateChange("listening");
    }
  }

  private startActiveTracking() {
    if (this.activeTimerStarted) {
      return;
    }

    this.activeTimerStarted = true;

    this.heartbeatTimer = window.setInterval(() => {
      void this.tickActive();
    }, 1000);
  }

  private async tickActive() {
    if (!this.sessionId || this.paused) {
      return;
    }

    if (!this.disableHeartbeat && !this.activeTimerStarted) {
      return;
    }

    if (!this.isMicActive() || !this.isPeerActive()) {
      return;
    }

    this.activeSeconds += 1;
    const remaining = getRemainingSeconds(this.activeSeconds, this.maxActiveSeconds);
    this.onRemainingSeconds(remaining);

    if (!this.warningShown && shouldWarnRemainingSeconds(remaining)) {
      this.warningShown = true;
      this.onWarning();
    }

    if (isSessionLimitReached(this.activeSeconds, this.maxActiveSeconds)) {
      this.onStateChange("usage_limit_reached");
      await this.stop("time_limit_reached");
      this.onLimitReached();
      return;
    }

    const response = await fetch(
      `/api/realtime/translation/session/${this.sessionId}/heartbeat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeSeconds: this.activeSeconds }),
      },
    ).catch(() => null);

    if (!response) {
      return;
    }

    const payload = (await response.json().catch(() => ({}))) as {
      forceEnd?: boolean;
      endReason?: string;
    };

    if (payload.forceEnd || payload.endReason === "admin_stopped") {
      this.onAdminStopped();
      await this.stop("admin_stopped");
    }
  }

  setOutputVolume(volume: number) {
    if (this.remoteAudio) {
      this.remoteAudio.volume = Math.min(1, Math.max(0, volume));
    }
  }

  setInputVolume(volume: number) {
    this.inputVolume = Math.min(1, Math.max(0, volume));
    if (this.inputGain) {
      this.inputGain.gain.value = this.inputVolume;
    }
  }

  async setOutputDevice(deviceId: string) {
    this.outputDeviceId = deviceId;
    await this.applyOutputRouting();
  }

  private async applyOutputRouting() {
    if (!this.remoteAudio || !this.outputDeviceId) {
      return;
    }
    await applyAudioOutputDevice(this.remoteAudio, this.outputDeviceId).catch(() => undefined);
  }

  setMicMuted(muted: boolean) {
    this.localStream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  setTranslationMuted(muted: boolean) {
    if (this.remoteAudio) {
      this.remoteAudio.muted = muted;
    }
  }

  /** @deprecated use setMicMuted */
  setOriginalAudioMuted(muted: boolean) {
    this.setMicMuted(muted);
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
    this.paused = false;
    this.translatedPartial = "";
    this.translatedFinals = [];
    if (this.translatedTextEmitTimer) {
      window.clearTimeout(this.translatedTextEmitTimer);
      this.translatedTextEmitTimer = null;
    }

    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    this.teardownLocalAudio();

    if (this.remoteAudio) {
      this.remoteAudio.pause();
      this.remoteAudio.srcObject = null;
      this.remoteAudio = null;
    }

    this.dataChannel?.close();
    this.dataChannel = null;
    this.peerConnection?.close();
    this.peerConnection = null;

    await this.notifyEnd(endReason, this.activeSeconds);

    this.activeTimerStarted = false;
    this.activeSeconds = 0;
    this.warningShown = false;
    this.onStateChange("session_ended");
  }

  private async notifyEnd(
    endReason:
      | "user_stopped"
      | "time_limit_reached"
      | "connection_failed"
      | "permission_denied"
      | "server_error"
      | "admin_stopped",
    activeSeconds: number,
  ) {
    if (!this.sessionId) {
      return;
    }

    const sessionId = this.sessionId;
    this.sessionId = null;

    await fetch(`/api/realtime/translation/session/${sessionId}/end`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endReason, activeSeconds }),
    }).catch(() => undefined);
  }
}
