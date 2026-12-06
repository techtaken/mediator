"use client";

import { useState } from "react";
import { LanguagePicker } from "@/components/room/LanguagePicker";
import { readLastLanguage, saveLastLanguage } from "@/lib/lastLanguage";
import type { Language } from "@/lib/types";

type Point = { title: string; body: string };

type Copy = {
  eyebrow: string;
  heading: string;
  question: string;
  changeLater: string;
  start: string;
  busy: string;
  leave: string;
  points: (retentionDays: number, invitedAs: string | null | undefined) => Point[];
};

// Written in advance (not translated by AI), so the promises read the same every time.
const COPY: Record<Language, Copy> = {
  en: {
    eyebrow: "Before we start",
    heading: "How Mediator works",
    question: "Which language should the mediator reply in?",
    changeLater: "You can change this later from Options.",
    start: "I understand, let's start",
    busy: "One moment…",
    leave: "You can leave at any time from the menu at the top.",
    points: (retentionDays, invitedAs) => [
      {
        title: "You're talking to an AI",
        body: "Mediator is an AI. It doesn't take sides, and it can't give legal, medical or financial advice.",
      },
      {
        title: "This room is private",
        body: "The other person sees your name, but never your chat. They only see words you review and approve.",
      },
      {
        title: "Your chat is stored encrypted",
        body: "The Mediator team can't read your private chat. To write replies, your messages are processed by Google's Gemini AI.",
      },
      {
        title: "You control your data",
        body: `${
          invitedAs ? `The person who invited you gave us the name "${invitedAs}", which you can change next. ` : ""
        }Delete your private chat any time from Options. ${
          retentionDays > 0 ? `Rooms are removed automatically after ${retentionDays} days. ` : ""
        }The mediator's working notes on each step are cleared after 30 days.`,
      },
      {
        title: "You can stop at any time",
        body: "Leave whenever you want, or ask to talk to a person instead.",
      },
      {
        title: "Not for emergencies",
        body: "If anyone is in danger, call 112. Mediator pauses if someone may be unsafe.",
      },
    ],
  },
  hinglish: {
    eyebrow: "Shuru karne se pehle",
    heading: "Mediator kaise kaam karta hai",
    question: "Mediator kis bhasha mein jawab de?",
    changeLater: "Ise baad mein Options se badal sakte hain.",
    start: "Samajh liya, shuru karein",
    busy: "Ek pal…",
    leave: "Aap upar wale menu se kabhi bhi chhod sakte hain.",
    points: (retentionDays, invitedAs) => [
      {
        title: "Aap ek AI se baat kar rahe hain",
        body: "Mediator ek AI hai. Yeh kisi ka paksh nahi leta, aur legal, medical ya financial salah nahi de sakta.",
      },
      {
        title: "Yeh room private hai",
        body: "Doosre insaan ko aapka naam dikhta hai, par aapki chat kabhi nahi. Unhe sirf wahi shabd dikhte hain jo aap padh kar approve karte hain.",
      },
      {
        title: "Aapki chat encrypted rakhi jaati hai",
        body: "Mediator team aapki private chat nahi padh sakti. Jawab likhne ke liye aapke messages Google ke Gemini AI se process hote hain.",
      },
      {
        title: "Aapka data aapke haath mein",
        body: `${
          invitedAs
            ? `Jinhone aapko invite kiya, unhone aapka naam "${invitedAs}" diya hai, jo aap agle step mein badal sakte hain. `
            : ""
        }Options se kabhi bhi apni private chat delete kar sakte hain. ${
          retentionDays > 0 ? `${retentionDays} din baad rooms apne aap hata diye jaate hain. ` : ""
        }Har step par mediator ke working notes 30 din baad mita diye jaate hain.`,
      },
      {
        title: "Aap kabhi bhi ruk sakte hain",
        body: "Jab chahein chhod dijiye, ya kisi insaan se baat karne ko kahiye.",
      },
      {
        title: "Emergency ke liye nahi",
        body: "Agar kisi ko khatra hai, to 112 par call karein. Agar kisi ki safety ka dar ho, to Mediator ruk jaata hai.",
      },
    ],
  },
  hi: {
    eyebrow: "शुरू करने से पहले",
    heading: "Mediator कैसे काम करता है",
    question: "मध्यस्थ किस भाषा में जवाब दे?",
    changeLater: "इसे बाद में Options से बदल सकते हैं।",
    start: "समझ लिया, शुरू करें",
    busy: "एक पल…",
    leave: "आप ऊपर वाले मेन्यू से कभी भी छोड़ सकते हैं।",
    points: (retentionDays, invitedAs) => [
      {
        title: "आप एक AI से बात कर रहे हैं",
        body: "Mediator एक AI है। यह किसी का पक्ष नहीं लेता, और कानूनी, चिकित्सा या आर्थिक सलाह नहीं दे सकता।",
      },
      {
        title: "यह कमरा निजी है",
        body: "दूसरे व्यक्ति को आपका नाम दिखता है, पर आपकी चैट कभी नहीं। उन्हें सिर्फ़ वही शब्द दिखते हैं जिन्हें आप पढ़कर मंज़ूर करते हैं।",
      },
      {
        title: "आपकी चैट एन्क्रिप्ट करके रखी जाती है",
        body: "Mediator की टीम आपकी निजी चैट नहीं पढ़ सकती। जवाब लिखने के लिए आपके संदेश Google के Gemini AI से प्रोसेस होते हैं।",
      },
      {
        title: "आपका डेटा आपके हाथ में",
        body: `${
          invitedAs
            ? `जिन्होंने आपको बुलाया है, उन्होंने आपका नाम "${invitedAs}" बताया है, जिसे आप अगले कदम में बदल सकते हैं। `
            : ""
        }Options से कभी भी अपनी निजी चैट मिटा सकते हैं। ${
          retentionDays > 0 ? `${retentionDays} दिन बाद कमरे अपने आप हटा दिए जाते हैं। ` : ""
        }हर कदम पर मध्यस्थ के काम के नोट्स 30 दिन बाद मिटा दिए जाते हैं।`,
      },
      {
        title: "आप कभी भी रुक सकते हैं",
        body: "जब चाहें छोड़ दीजिए, या किसी इंसान से बात करने के लिए कहिए।",
      },
      {
        title: "आपात स्थिति के लिए नहीं",
        body: "अगर किसी को ख़तरा है, तो 112 पर कॉल करें। अगर किसी की सुरक्षा को ख़तरा लगे, तो Mediator रुक जाता है।",
      },
    ],
  },
};

/**
 * Shown before a person's first message. The language is picked first, and the
 * whole card switches to it at once (no server call). It's sent to the server
 * together with "I understand, let's start". The last pick is remembered on
 * this device for the next conversation.
 */
type Props = {
  retentionDays: number;
  invitedAs?: string | null;
  language: Language | null;
  onAccept: (language: Language | null) => Promise<void>;
};

export function ConsentCard({ retentionDays, invitedAs, language, onAccept }: Props) {
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Language | null>(() => language ?? readLastLanguage());
  const copy = COPY[picked ?? "en"];

  async function accept() {
    setBusy(true);
    try {
      saveLastLanguage(picked);
      await onAccept(picked);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex-1 overflow-y-auto px-4 py-6">
      {/* Letter spacing breaks Devanagari apart, so Hindi gets plain text here. */}
      <p className={`font-medium text-terracotta ${picked === "hi" ? "text-sm" : "text-xs tracking-[0.18em] uppercase"}`}>
        {copy.eyebrow}
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink">{copy.heading}</h1>

      <div className="mt-5 rounded-3xl border border-ink/10 px-4 py-3.5">
        <p className="text-[15px] text-ink">{copy.question}</p>
        <LanguagePicker value={picked} onChange={setPicked} />
        <p className="mt-2 text-[13px] text-muted">{copy.changeLater}</p>
      </div>

      <ul className="mt-5 space-y-3">
        {copy.points(retentionDays, invitedAs).map((point, index) => (
          <li key={index} className="flex gap-3 rounded-3xl bg-card p-4 shadow-[0_1px_0_rgba(36,28,22,0.08)]">
            <span className="font-[family-name:var(--font-display)] text-lg leading-none text-terracotta">{index + 1}</span>
            <span>
              <span className="block text-[15px] font-medium text-ink">{point.title}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-muted">{point.body}</span>
            </span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => void accept()}
        disabled={busy}
        className="mt-6 w-full rounded-full bg-teal px-5 py-3.5 text-base font-medium text-card disabled:opacity-50"
      >
        {busy ? copy.busy : copy.start}
      </button>
      <p className="mt-3 text-center text-xs text-muted">{copy.leave}</p>
    </section>
  );
}
