export type TranslatedTextUpdate = {
  partial: string;
  finals: string[];
};

export const EMPTY_TRANSLATED_TEXT: TranslatedTextUpdate = {
  partial: "",
  finals: [],
};
