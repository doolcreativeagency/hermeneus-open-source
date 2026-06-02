"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import type { TranscriptUpdate } from "@/lib/webrtc/realtime-translator-client";

/** ~2× previous body size (was text-sm ≈ 0.875rem). */
const TRANSCRIPT_FONT_SIZE = "1.75rem";
const TRANSCRIPT_LINE_HEIGHT = 1.45;
/** Visible lines in the teleprompter viewport. */
const VISIBLE_LINES = 7.5;
const MIN_CHARS_PER_LINE = 14;
const APPROX_CHARACTER_WIDTH = 0.56;

const VIEWPORT_HEIGHT = `calc(${VISIBLE_LINES} * ${TRANSCRIPT_LINE_HEIGHT} * ${TRANSCRIPT_FONT_SIZE})`;

function splitIntoStableLines(text: string, maxChars: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (currentLine && nextLine.length > maxChars) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = nextLine;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

export function TranscriptPanel({ transcript }: { transcript: TranscriptUpdate }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [maxCharsPerLine, setMaxCharsPerLine] = useState(36);
  const hasContent = transcript.finals.length > 0 || transcript.partial.length > 0;
  const partialLines = useMemo(
    () => splitIntoStableLines(transcript.partial, maxCharsPerLine),
    [transcript.partial, maxCharsPerLine],
  );

  useEffect(() => {
    const measureElement = measureRef.current;
    if (!measureElement) {
      return;
    }

    const updateLineLength = () => {
      const fontSize = Number.parseFloat(getComputedStyle(measureElement).fontSize);
      const averageCharacterWidth = fontSize * APPROX_CHARACTER_WIDTH;
      const nextMaxChars = Math.max(
        MIN_CHARS_PER_LINE,
        Math.floor(measureElement.clientWidth / averageCharacterWidth),
      );
      setMaxCharsPerLine(nextMaxChars);
    };

    updateLineLength();
    const resizeObserver = new ResizeObserver(updateLineLength);
    resizeObserver.observe(measureElement);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport || !hasContent) {
      return;
    }

    viewport.scrollTo({
      top: viewport.scrollHeight,
      behavior: "smooth",
    });
  }, [transcript.finals, transcript.partial, hasContent]);

  return (
    <Card className="space-y-3">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
          {t.translator.transcriptTitle}
        </p>
        {transcript.partial ? (
          <p className="mt-1 text-xs text-muted">{t.translator.transcriptLive}</p>
        ) : null}
      </div>

      <div className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-card to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-card to-transparent"
          aria-hidden
        />

        <div
          ref={scrollRef}
          aria-live="polite"
          className="overflow-x-hidden overflow-y-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          style={{
            height: VIEWPORT_HEIGHT,
            fontSize: TRANSCRIPT_FONT_SIZE,
            lineHeight: TRANSCRIPT_LINE_HEIGHT,
          }}
        >
          <div
            ref={measureRef}
            className="flex min-h-full flex-col justify-end gap-2 px-0.5 py-2 font-semibold text-neutral-950 dark:text-neutral-50"
          >
            {transcript.finals.map((line, index) => (
              <p key={`${index}-${line.slice(0, 12)}`} className="[overflow-wrap:anywhere]">
                {line}
              </p>
            ))}
            {partialLines.map((line, index) => (
              <p
                key={`${index}-${line}`}
                className="whitespace-nowrap text-neutral-900 dark:text-neutral-100"
              >
                {line}
              </p>
            ))}
            {!hasContent ? (
              <p className="text-center font-normal text-muted">{t.translator.transcriptEmpty}</p>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}
