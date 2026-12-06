import type { Language } from "@/lib/types";

// The language this person picked last time, kept on this device so the next
// conversation starts with it already selected.
const KEY = "mediator:last-language";
const LANGUAGES: Language[] = ["en", "hinglish", "hi"];

export function readLastLanguage(): Language | null {
  try {
    const value = localStorage.getItem(KEY);
    return LANGUAGES.includes(value as Language) ? (value as Language) : null;
  } catch {
    return null;
  }
}

export function saveLastLanguage(language: Language | null) {
  if (!language) return;
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Private browsing or storage full: they just pick again next time.
  }
}
