import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { usePrefs, useUi } from '../store/prefs';
import { useApp } from '../store/app';
import { speech } from '../services/speech';
import { seniorDisplayName } from '../store/selectors';

export const useNow = (ms = 30_000) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
};

export const useLang = () => usePrefs((s) => s.language);

export const useOnline = () => {
  const net = useUi((s) => s.networkOnline);
  const workOffline = useApp((s) => s.workOffline);
  return net && !workOffline;
};

export const useSpeechState = () => useSyncExternalStore((cb) => speech.subscribe(cb) as () => void, speech.getState, speech.getState);

/** Speak with the person's language and speed preferences */
export const useSpeak = () => {
  const lang = useLang();
  const rate = usePrefs((s) => s.speechRate);
  return (text: string) => speech.speak(text, lang, rate);
};

/** The senior's display name, with a respectful fallback */
export const useSeniorName = () => {
  const { t } = useTranslation();
  const name = useApp(seniorDisplayName);
  return name || t('family.nameFallback');
};
