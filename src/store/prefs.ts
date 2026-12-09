import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../types';

/** Non-sensitive display preferences: kept in localStorage so they apply before IndexedDB loads. */
export interface Prefs {
  language: Language;
  textSize: 'small' | 'normal' | 'large' | 'xl';
  contrast: 'standard' | 'high';
  motion: 'normal' | 'reduced';
  spacing: 'normal' | 'relaxed';
  focus: 'standard' | 'strong';
  speechRate: number;
}

export const DEFAULT_PREFS: Prefs = {
  language: 'en',
  textSize: 'normal',
  contrast: 'standard',
  motion: 'normal',
  spacing: 'normal',
  focus: 'standard',
  speechRate: 0.9,
};

interface PrefsStore extends Prefs {
  set: (p: Partial<Prefs>) => void;
  reset: () => void;
}

export const usePrefs = create<PrefsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFS,
      set: (p) => set(p),
      reset: () => set({ ...DEFAULT_PREFS }),
    }),
    { name: 'parvah-prefs' },
  ),
);

/** Ephemeral UI state */
export interface Toast {
  id: number;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
}
interface UiStore {
  networkOnline: boolean;
  toasts: Toast[];
  toast: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
  setNetwork: (on: boolean) => void;
}
let toastId = 0;
export const useUi = create<UiStore>()((set) => ({
  networkOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
  toasts: [],
  toast: (message, tone = 'success') => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, tone, message }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 5000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setNetwork: (networkOnline) => set({ networkOnline }),
}));
