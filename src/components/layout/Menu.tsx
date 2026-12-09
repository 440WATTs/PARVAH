import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, Languages, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '../ui';
import { usePrefs } from '../../store/prefs';
import type { Language } from '../../types';

/** Disclosure-style dropdown: button + panel, closes on Escape and outside click. */
export function Menu({ label, icon: Icon, badge, trigger, children, align = 'right', panelClass }: {
  label: string;
  icon?: LucideIcon;
  badge?: number;
  trigger?: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  panelClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        (ref.current?.querySelector('button') as HTMLButtonElement | null)?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={badge ? `${label}: ${badge > 9 ? '9+' : badge}` : label}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-ink transition-base hover:bg-primary-light aria-expanded:bg-primary-light"
      >
        {trigger ?? (Icon && <Icon className="size-6" aria-hidden />)}
        {!!badge && (
          <span className="absolute -right-0.5 -top-0.5 min-w-6 rounded-full bg-error px-1.5 text-center text-xs font-bold leading-6 text-white" aria-hidden>
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </button>
      {open && (
        <div id={id} className={cx('card absolute top-full z-40 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden p-2 animate-fade-up', align === 'right' ? 'right-0' : 'left-0', panelClass)}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon: Icon, children, onClick, active }: { icon?: LucideIcon; children: ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active || undefined}
      className={cx('flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-lg transition-base hover:bg-primary-light', active && 'font-bold text-primary-dark')}
    >
      {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
      <span className="flex-1">{children}</span>
      {active && <Check className="size-5 text-primary" aria-hidden />}
    </button>
  );
}

export const LANGS: Language[] = ['en', 'hi', 'ne'];

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const lang = usePrefs((s) => s.language);
  const set = usePrefs((s) => s.set);
  return (
    <Menu
      label={`${t('lang.label')}: ${t(`lang.${lang}`)}`}
      trigger={
        <>
          <Languages className="size-6" aria-hidden />
          {!compact && <span className="text-base font-bold" lang={lang}>{t(`lang.${lang}`)}</span>}
        </>
      }
    >
      {(close) =>
        LANGS.map((l) => (
          <MenuItem key={l} active={l === lang} onClick={() => { set({ language: l }); close(); }}>
            <span lang={l}>{t(`lang.${l}`)}</span>
          </MenuItem>
        ))
      }
    </Menu>
  );
}

/** Inline language pills, used on the welcome screen and settings */
export function LanguagePills() {
  const { t } = useTranslation();
  const lang = usePrefs((s) => s.language);
  const set = usePrefs((s) => s.set);
  return (
    <div role="radiogroup" aria-label={t('lang.label')} className="flex flex-wrap gap-2">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === lang}
          lang={l}
          onClick={() => set({ language: l })}
          className={cx('min-h-12 cursor-pointer rounded-full border-2 px-5 text-lg font-bold transition-base', l === lang ? 'border-primary bg-primary text-white' : 'border-line-strong bg-surface hover:border-primary')}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}
