import type { Language } from '../types';

/**
 * Speech output uses the browser's speechSynthesis. Voice quality and language
 * coverage depend on the voices installed on the device; `hasVoiceFor` lets the
 * UI say so honestly.
 */
const voiceLang: Record<Language, string[]> = {
  en: ['en-IN', 'en-GB', 'en-US', 'en'],
  hi: ['hi-IN', 'hi'],
  ne: ['ne-NP', 'ne', 'hi-IN'],
};

type Listener = (state: SpeechState) => void;
export type SpeechState = 'idle' | 'speaking' | 'paused';

let state: SpeechState = 'idle';
let lastText = '';
let lastLang: Language = 'en';
const listeners = new Set<Listener>();
const setState = (s: SpeechState) => {
  state = s;
  listeners.forEach((l) => l(s));
};

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

const pickVoice = (lang: Language) => {
  const voices = synth()?.getVoices() ?? [];
  for (const code of voiceLang[lang]) {
    const v = voices.find((x) => x.lang.toLowerCase().startsWith(code.toLowerCase()));
    if (v) return v;
  }
  return undefined;
};

export const speech = {
  supported: () => !!synth(),
  hasVoiceFor: (lang: Language) => !!pickVoice(lang),
  getState: () => state,
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  speak(text: string, lang: Language, rate = 1) {
    const s = synth();
    if (!s || !text.trim()) return false;
    s.cancel();
    lastText = text;
    lastLang = lang;
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.lang = v?.lang ?? voiceLang[lang][0];
    u.rate = rate;
    u.onstart = () => setState('speaking');
    u.onend = () => setState('idle');
    u.onerror = () => setState('idle');
    s.speak(u);
    setState('speaking');
    return true;
  },
  repeat(rate = 1) {
    return lastText ? speech.speak(lastText, lastLang, rate) : false;
  },
  pause() {
    synth()?.pause();
    setState('paused');
  },
  resume() {
    synth()?.resume();
    setState('speaking');
  },
  stop() {
    synth()?.cancel();
    setState('idle');
  },
};

/* ---------- Speech recognition (upgradeable seam) ---------- */

export interface RecognitionService {
  supported(): boolean;
  listen(lang: Language, onResult: (text: string) => void, onEnd: (error?: string) => void): () => void;
}

type SR = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
};

const SRCtor = () =>
  (typeof window !== 'undefined' &&
    ((window as unknown as { SpeechRecognition?: new () => SR }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition)) ||
  null;

/** Browser speech recognition. Accuracy per language is not verified by PARVAH. */
export const browserRecognition: RecognitionService = {
  supported: () => !!SRCtor(),
  listen(lang, onResult, onEnd) {
    const C = SRCtor();
    if (!C) {
      onEnd('unsupported');
      return () => {};
    }
    const r = new C();
    r.lang = voiceLang[lang][0];
    r.interimResults = false;
    r.maxAlternatives = 1;
    let err: string | undefined;
    r.onresult = (e) => onResult(e.results[0][0].transcript);
    r.onerror = (e) => (err = e.error);
    r.onend = () => onEnd(err);
    r.start();
    return () => r.abort();
  },
};

export const recognition: RecognitionService = browserRecognition;
