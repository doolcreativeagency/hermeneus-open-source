"use client";

import { Label, Select } from "@/components/ui";
import { t } from "@/lib/i18n";
import type { OutputMode } from "@/lib/output-modes";

const MODE_LABELS: Record<OutputMode, string> = {
  voice: t.translator.outputModeVoice,
  text: t.translator.outputModeText,
  voice_text: t.translator.outputModeVoiceText,
};

export function OutputModeSelector({
  value,
  allowed,
  disabled,
  onChange,
}: {
  value: OutputMode;
  allowed: OutputMode[];
  disabled?: boolean;
  onChange: (mode: OutputMode) => void;
}) {
  if (allowed.length <= 1) {
    return null;
  }

  return (
    <div>
      <Label>{t.translator.outputMode}</Label>
      <Select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as OutputMode)}
      >
        {allowed.map((mode) => (
          <option key={mode} value={mode}>
            {MODE_LABELS[mode]}
          </option>
        ))}
      </Select>
    </div>
  );
}
