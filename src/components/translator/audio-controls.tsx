"use client";

import { useEffect, useState } from "react";
import { Label, Select } from "@/components/ui";
import { t } from "@/lib/i18n";
import {
  listAudioDevices,
  supportsOutputSelection,
} from "@/lib/webrtc/audio-devices";

type AudioControlsProps = {
  disabled?: boolean;
  hideOutput?: boolean;
  inputDeviceId: string;
  outputDeviceId: string;
  inputVolume: number;
  outputVolume: number;
  micMuted: boolean;
  translationMuted: boolean;
  onInputDeviceChange: (deviceId: string) => void;
  onOutputDeviceChange: (deviceId: string) => void;
  onInputVolumeChange: (volume: number) => void;
  onOutputVolumeChange: (volume: number) => void;
  onMicMutedChange: (muted: boolean) => void;
  onTranslationMutedChange: (muted: boolean) => void;
  onDevicesReady?: () => void;
};

export function AudioControls({
  disabled = false,
  hideOutput = false,
  inputDeviceId,
  outputDeviceId,
  inputVolume,
  outputVolume,
  micMuted,
  translationMuted,
  onInputDeviceChange,
  onOutputDeviceChange,
  onInputVolumeChange,
  onOutputVolumeChange,
  onMicMutedChange,
  onTranslationMutedChange,
  onDevicesReady,
}: AudioControlsProps) {
  const [inputs, setInputs] = useState<{ deviceId: string; label: string }[]>([]);
  const [outputs, setOutputs] = useState<{ deviceId: string; label: string }[]>([]);
  const outputSupported = supportsOutputSelection();

  useEffect(() => {
    async function loadDevices() {
      try {
        const { inputs: inDevs, outputs: outDevs } = await listAudioDevices();
        setInputs(inDevs);
        setOutputs(outDevs);

        if (!inputDeviceId && inDevs[0]) {
          onInputDeviceChange(inDevs[0].deviceId);
        }
        if (!outputDeviceId && outDevs[0]) {
          onOutputDeviceChange(outDevs[0].deviceId);
        }

        onDevicesReady?.();
      } catch {
        // Permission not granted yet; devices load after mic prep.
      }
    }

    void loadDevices();

    const handler = () => {
      void loadDevices();
    };
    navigator.mediaDevices?.addEventListener("devicechange", handler);
    return () => navigator.mediaDevices?.removeEventListener("devicechange", handler);
  }, [
    inputDeviceId,
    onDevicesReady,
    onInputDeviceChange,
    onOutputDeviceChange,
    outputDeviceId,
  ]);

  return (
    <div className="space-y-5 border-t border-border/60 pt-6">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
        {t.translator.audioSection}
      </p>

      <div>
        <Label>{t.translator.microphone}</Label>
        <Select
          value={inputDeviceId}
          disabled={disabled || inputs.length === 0}
          onChange={(event) => onInputDeviceChange(event.target.value)}
        >
          {inputs.length === 0 ? (
            <option value="">{t.translator.defaultDevice}</option>
          ) : (
            inputs.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label}
              </option>
            ))
          )}
        </Select>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{t.translator.micHint}</p>
      </div>

      {hideOutput ? null : (
        <>
          <div>
            <Label>{t.translator.speaker}</Label>
            {outputSupported ? (
              <Select
                value={outputDeviceId}
                disabled={disabled || outputs.length === 0}
                onChange={(event) => onOutputDeviceChange(event.target.value)}
              >
                {outputs.length === 0 ? (
                  <option value="">{t.translator.defaultDevice}</option>
                ) : (
                  outputs.map((device) => (
                    <option key={device.deviceId} value={device.deviceId}>
                      {device.label}
                    </option>
                  ))
                )}
              </Select>
            ) : (
              <p className="mt-2 text-sm text-muted">{t.translator.speakerAuto}</p>
            )}
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{t.translator.speakerHint}</p>
          </div>
        </>
      )}

      <div>
        <Label>{t.translator.inputVolume}</Label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          disabled={disabled}
          value={inputVolume}
          onChange={(event) => onInputVolumeChange(Number(event.target.value))}
          className="mt-2 w-full accent-foreground"
          aria-label={t.translator.inputVolume}
        />
      </div>

      {hideOutput ? null : (
        <div>
          <Label>{t.translator.outputVolume}</Label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={outputVolume}
            onChange={(event) => onOutputVolumeChange(Number(event.target.value))}
            className="mt-2 w-full accent-foreground"
            aria-label={t.translator.outputVolume}
          />
        </div>
      )}

      <div className={`grid gap-3 ${hideOutput ? "grid-cols-1" : "grid-cols-2"}`}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onMicMutedChange(!micMuted)}
          className={`rounded-2xl border px-3 py-3 text-sm font-medium transition ${
            micMuted
              ? "border-danger/40 bg-danger/10 text-danger"
              : "border-border/80 bg-surface text-foreground"
          }`}
        >
          {micMuted ? t.translator.unmuteMic : t.translator.muteMicBtn}
        </button>
        {hideOutput ? null : (
          <button
            type="button"
            onClick={() => onTranslationMutedChange(!translationMuted)}
            className={`rounded-2xl border px-3 py-3 text-sm font-medium transition ${
              translationMuted
                ? "border-danger/40 bg-danger/10 text-danger"
                : "border-border/80 bg-surface text-foreground"
            }`}
          >
            {translationMuted ? t.translator.unmuteTranslation : t.translator.muteTranslation}
          </button>
        )}
      </div>
    </div>
  );
}
