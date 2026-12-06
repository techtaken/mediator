"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Language } from "@/lib/types";

// The browser's own speech recognition (Chrome, Edge, Safari). Not in Firefox.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function recognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};
function useSupported() {
  return useSyncExternalStore(noop, () => recognitionClass() !== null, () => false);
}

// Hindi in Devanagari for "hi"; Indian English handles English and Hinglish best.
const SPEECH_LANG: Record<Language, string> = { en: "en-IN", hinglish: "en-IN", hi: "hi-IN" };

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser's site settings to speak.",
  "service-not-allowed": "Microphone access is blocked. Allow it in your browser's site settings to speak.",
  "no-speech": "Didn't catch anything. Tap the mic and try again.",
  network: "Speech needs an internet connection. Please type instead.",
  "audio-capture": "No microphone found.",
};

type Props = {
  language: Language | null | undefined;
  /** The message box's text before speaking started, plus what's been said so far. */
  onText: (text: string) => void;
  current: string;
  disabled?: boolean;
  onError: (message: string) => void;
};

/** Speak instead of typing. The words go into the message box to check before sending. */
export function MicButton({ language, onText, current, disabled, onError }: Props) {
  const supported = useSupported();
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => () => recognition.current?.abort(), []);

  if (!supported) return null;

  function start() {
    const Klass = recognitionClass();
    if (!Klass) return;
    const rec = new Klass();
    rec.lang = SPEECH_LANG[language ?? "en"];
    rec.continuous = true;
    rec.interimResults = true;
    const before = current.trim();
    let finalText = "";
    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      onText([before, (finalText + interim).trim()].filter(Boolean).join(" "));
    };
    rec.onerror = (event) => {
      if (event.error !== "aborted") onError(ERRORS[event.error] ?? "Speech didn't work this time. Please type instead.");
    };
    rec.onend = () => setListening(false);
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      onError("Speech didn't work this time. Please type instead.");
    }
  }

  function stop() {
    recognition.current?.stop();
    setListening(false);
  }

  return (
    <button
      type="button"
      onClick={listening ? stop : start}
      disabled={disabled}
      aria-pressed={listening}
      aria-label={listening ? "Stop speaking" : "Speak instead of typing"}
      title={listening ? "Stop" : "Speak instead of typing"}
      className={`shrink-0 rounded-full p-3 disabled:opacity-40 ${
        listening ? "animate-pulse bg-terracotta text-card" : "border border-ink/10 bg-card text-ink"
      }`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
      </svg>
    </button>
  );
}

export function useSpeechSupported() {
  return useSupported();
}
