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
  onListeningChange?: (listening: boolean) => void;
};

/** Speak instead of typing. The words go into the message box to check before sending. */
export function MicButton({ language, onText, current, disabled, onError, onListeningChange }: Props) {
  const supported = useSupported();
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  // The last text the mic put in the box. If the box no longer holds it (sent
  // and cleared, or edited), the mic restarts so old words can't come back.
  const lastWritten = useRef<string | null>(null);
  const wantOn = useRef(false);

  useEffect(() => () => {
    wantOn.current = false;
    recognition.current?.abort();
  }, []);

  useEffect(() => {
    onListeningChange?.(listening);
  }, [listening, onListeningChange]);

  useEffect(() => {
    if (!wantOn.current || lastWritten.current === null || current === lastWritten.current) return;
    // Box changed outside the mic: drop this recognition and listen afresh.
    const old = recognition.current;
    if (old) {
      old.onresult = null;
      old.onend = null;
      old.onerror = null;
      old.abort();
    }
    begin(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  if (!supported) return null;

  function begin(base: string) {
    const Klass = recognitionClass();
    if (!Klass) return;
    const rec = new Klass();
    rec.lang = SPEECH_LANG[language ?? "en"];
    rec.continuous = true;
    rec.interimResults = true;
    const before = base.trim();
    lastWritten.current = base;
    rec.onresult = (event) => {
      if (recognition.current !== rec) return;
      // Rebuild from every result so nothing is counted twice.
      let finalText = "";
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript + " ";
        else interim += result[0].transcript;
      }
      const text = [before, (finalText + interim).replace(/\s+/g, " ").trim()].filter(Boolean).join(" ");
      lastWritten.current = text;
      onText(text);
    };
    rec.onerror = (event) => {
      if (event.error === "aborted" || event.error === "no-speech") return;
      wantOn.current = false;
      onError(ERRORS[event.error] ?? "Speech didn't work this time. Please type instead.");
    };
    rec.onend = () => {
      if (recognition.current !== rec) return;
      // Browsers stop after a pause; keep listening until the person taps stop.
      if (wantOn.current) begin(lastWritten.current ?? "");
      else setListening(false);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      wantOn.current = false;
      setListening(false);
      onError("Speech didn't work this time. Please type instead.");
    }
  }

  function start() {
    wantOn.current = true;
    begin(current);
  }

  function stop() {
    wantOn.current = false;
    recognition.current?.stop();
    setListening(false);
  }

  return (
    <button
      type="button"
      onClick={listening ? stop : start}
      disabled={disabled && !listening}
      aria-pressed={listening}
      aria-label={listening ? "Stop listening" : "Speak instead of typing"}
      title={listening ? "Stop listening" : "Speak instead of typing"}
      className={`relative shrink-0 self-end rounded-full p-3 disabled:opacity-40 ${
        listening ? "bg-terracotta text-card ring-4 ring-terracotta/25 animate-pulse" : "border border-ink/10 bg-card text-ink"
      }`}
    >
      <svg className="relative" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
      </svg>
    </button>
  );
}

export function useSpeechSupported() {
  return useSupported();
}
