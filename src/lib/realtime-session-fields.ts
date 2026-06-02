import { OPENAI_TRANSLATION_MODEL } from "@/lib/openai";
import { modeNeedsText, type OutputMode } from "@/lib/output-modes";

export function sessionModelFieldsForMode(outputMode: OutputMode) {
  return {
    outputMode,
    transcriptEnabled: modeNeedsText(outputMode),
    openaiModel: OPENAI_TRANSLATION_MODEL,
    transcriptionModel: null,
  };
}
