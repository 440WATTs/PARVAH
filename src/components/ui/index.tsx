import { useId, type ComponentProps, type ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------------- Buttons ---------------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft' | 'outline-danger';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark border border-primary',
  secondary: 'bg-surface text-primary-dark border-2 border-primary hover:bg-primary-light',
  ghost: 'bg-transparent text-primary-dark hover:bg-primary-light border border-transparent',
  danger: 'bg-error text-white hover:bg-error-dark border border-error',
  'outline-danger': 'bg-surface text-error border-2 border-error hover:bg-error-light',
  soft: 'bg-primary-light text-primary-dark hover:bg-[#d4e9de] border border-transparent',
};
const sizes: Record<Size, string> = {
  sm: 'min-h-12 px-4 text-base gap-2',
  md: 'min-h-14 px-6 text-lg gap-2.5',
  lg: 'min-h-16 px-7 text-xl gap-3',
  xl: 'min-h-24 px-4 sm:px-8 text-2xl sm:text-3xl gap-3 sm:gap-4 tracking-wide',
};

export const btn = (variant: Variant = 'primary', size: Size = 'md', full = false) =>
  cx(
    'inline-flex items-center justify-center rounded-xl font-bold transition-base select-none text-center leading-tight [&>svg]:shrink-0',
    'disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-50 cursor-pointer no-underline',
    variants[variant], sizes[size], full && 'w-full',
  );

interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  icon?: LucideIcon;
  loading?: boolean;
}
export function Button({ variant, size, full, icon: Icon, loading, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={cx(btn(variant, size, full), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Loader2 className="size-6 animate-spin" aria-hidden /> : Icon && <Icon className={size === 'xl' ? 'size-9' : 'size-6'} aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: Icon, className, badge, ...rest }: ComponentProps<'button'> & { label: string; icon: LucideIcon; badge?: number }) {
  return (
    <button
      type="button"
      aria-label={badge ? `${label} (${badge})` : label}
      title={label}
      className={cx('relative inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-ink hover:bg-primary-light transition-base cursor-pointer', className)}
      {...rest}
    >
      <Icon className="size-6" aria-hidden />
      {!!badge && (
        <span className="absolute -right-0.5 -top-0.5 min-w-6 rounded-full bg-error px-1.5 text-center text-xs font-bold leading-6 text-white" aria-hidden>
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  );
}

/* ---------------- Surfaces ---------------- */
export function Card({ className, children, as: Tag = 'section', ...rest }: ComponentProps<'section'> & { as?: 'section' | 'div' | 'article' | 'li' }) {
  return (
    <Tag className={cx('card p-6 sm:p-7', className)} {...(rest as object)}>
      {children}
    </Tag>
  );
}

export function CardTitle({ icon: Icon, children, action, id, tone = 'primary' }: { icon?: LucideIcon; children: ReactNode; action?: ReactNode; id?: string; tone?: 'primary' | 'error' | 'warning' | 'info' }) {
  const toneCls = { primary: 'bg-primary-light text-primary', error: 'bg-error-light text-error', warning: 'bg-warning-light text-warning', info: 'bg-info-light text-info' }[tone];
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-3 text-2xl font-bold">
        {Icon && (
          <span className={cx('inline-flex size-11 shrink-0 items-center justify-center rounded-xl', toneCls)} aria-hidden>
            <Icon className="size-6" />
          </span>
        )}
        <span>{children}</span>
      </h2>
      {action}
    </div>
  );
}

type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'primary';
const tones: Record<Tone, string> = {
  neutral: 'bg-[#eef2ef] text-ink-2 border-line',
  success: 'bg-success-light text-success border-success/30',
  warning: 'bg-warning-light text-warning border-warning/30',
  error: 'bg-error-light text-error border-error/30',
  info: 'bg-info-light text-info border-info/30',
  primary: 'bg-primary-light text-primary-dark border-primary/30',
};
export function Badge({ tone = 'neutral', icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold leading-snug', tones[tone], className)}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

export function Notice({ tone = 'info', icon: Icon, title, children, className }: { tone?: Tone; icon?: LucideIcon; title?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex gap-3 rounded-xl border p-4', tones[tone], className)} role={tone === 'error' ? 'alert' : undefined}>
      {Icon && <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />}
      <div className="min-w-0 text-base text-ink">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="text-ink-2">{children}</div>}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action, icon: Icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3 text-4xl font-bold tracking-tight">
          {Icon && <Icon className="size-9 text-primary" aria-hidden />}
          {title}
        </h1>
        {subtitle && <p className="mt-2 max-w-2xl text-lg text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <span className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-primary-light text-primary" aria-hidden>
        <Icon className="size-8" />
      </span>
      <p className="text-xl font-bold">{title}</p>
      {body && <p className="mt-2 max-w-md text-ink-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-ink-2" role="status" aria-live="polite">
      <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
      <p className="text-lg">{label ?? t('common.loading')}</p>
    </div>
  );
}

export function Avatar({ name, size = 'md', tone = 'primary' }: { name: string; size?: 'sm' | 'md' | 'lg'; tone?: 'primary' | 'warm' | 'info' }) {
  const initials = name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '•';
  const s = { sm: 'size-11 text-base', md: 'size-14 text-xl', lg: 'size-20 text-3xl' }[size];
  const c = { primary: 'bg-primary-light text-primary-dark', warm: 'bg-warning-light text-warning', info: 'bg-info-light text-info' }[tone];
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-bold', s, c)} aria-hidden>
      {initials}
    </span>
  );
}

export function Logo({ size = 'md', inverse = false, wordmarkClassName }: { size?: 'sm' | 'md' | 'lg'; inverse?: boolean; wordmarkClassName?: string }) {
  const s = { sm: 'size-10', md: 'size-12', lg: 'size-16' }[size];
  return (
    <span className="inline-flex items-center gap-3">
      <svg viewBox="0 0 64 64" className={s} aria-hidden>
        <rect width="64" height="64" rx="16" fill={inverse ? '#fff' : 'var(--color-primary)'} />
        <path d="M32 48s-14-8.6-14-19.2C18 23.3 22 20 26.2 20c2.6 0 4.6 1.3 5.8 3.2C33.2 21.3 35.2 20 37.8 20 42 20 46 23.3 46 28.8 46 39.4 32 48 32 48z" fill={inverse ? 'var(--color-primary)' : '#fff'} />
        <path d="M24 33h6l2-4 3 8 2-4h3" fill="none" stroke={inverse ? '#fff' : 'var(--color-primary)'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={cx('flex flex-col leading-none', wordmarkClassName)}>
        <span className={cx('font-bold tracking-[0.14em]', size === 'lg' ? 'text-3xl' : 'text-xl', inverse ? 'text-white' : 'text-ink')}>PARVAH</span>
        <span className={cx('mt-1 font-semibold', size === 'lg' ? 'text-lg' : 'text-sm', inverse ? 'text-white/85' : 'text-primary')} lang="hi">परवाह</span>
      </span>
    </span>
  );
}

/* ---------------- Form fields ---------------- */
interface FieldBase {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
}

function FieldShell({ id, label, hint, error, optional, children }: FieldBase & { id: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-lg font-bold text-ink">
        {label}
        {optional && <span className="ml-2 text-base font-normal text-ink-2">({t('common.optional')})</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="-mt-1 text-base text-ink-2">{hint}</p>}
      {children}
      {error && (
        <p id={`${id}-err`} className="flex items-center gap-2 text-base font-bold text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const controlCls = (error?: string) =>
  cx(
    'w-full min-h-14 rounded-xl border-2 bg-surface px-4 text-lg text-ink placeholder:text-ink-2/70 transition-base',
    'hover:border-ink focus:border-primary focus:outline-none',
    error ? 'border-error' : 'border-line-strong',
  );

const describedBy = (id: string, hint?: ReactNode, error?: string) => [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;

export function TextInput({ label, hint, error, optional, className, id: idProp, ...rest }: FieldBase & ComponentProps<'input'>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional}>
      <input id={id} className={cx(controlCls(error), className)} aria-invalid={!!error || undefined} aria-describedby={describedBy(id, hint, error)} {...rest} />
    </FieldShell>
  );
}

export function SelectInput({ label, hint, error, optional, className, children, id: idProp, ...rest }: FieldBase & ComponentProps<'select'>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional}>
      <select id={id} className={cx(controlCls(error), 'cursor-pointer pr-10', className)} aria-invalid={!!error || undefined} aria-describedby={describedBy(id, hint, error)} {...rest}>
        {children}
      </select>
    </FieldShell>
  );
}

export function TextArea({ label, hint, error, optional, className, id: idProp, ...rest }: FieldBase & ComponentProps<'textarea'>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional}>
      <textarea id={id} rows={3} className={cx(controlCls(error), 'py-3', className)} aria-invalid={!!error || undefined} aria-describedby={describedBy(id, hint, error)} {...rest} />
    </FieldShell>
  );
}

/** Accessible on/off switch with a large hit area */
export function Toggle({ label, desc, checked, onChange, disabled }: { label: ReactNode; desc?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-surface p-4">
      <div className="min-w-0">
        <p id={`${id}-l`} className="text-lg font-bold">{label}</p>
        {desc && <p id={`${id}-d`} className="mt-1 text-base text-ink-2">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={desc ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 inline-flex h-10 w-[4.5rem] shrink-0 cursor-pointer items-center rounded-full border-2 transition-base disabled:cursor-not-allowed disabled:opacity-50', checked ? 'border-primary bg-primary' : 'border-line-strong bg-[#e9eeeb]')}
      >
        <span className={cx('absolute size-7 rounded-full bg-white shadow transition-base', checked ? 'left-[calc(100%-2rem)]' : 'left-1')} />
      </button>
    </div>
  );
}

/** Radio group rendered as large segmented buttons */
export function Segmented<T extends string>({ label, value, options, onChange, columns }: { label: ReactNode; value: T; options: { value: T; label: ReactNode; icon?: LucideIcon }[]; onChange: (v: T) => void; columns?: number }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-lg font-bold">{label}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns ? `${100 / columns - 4}%` : '8.5rem'}, 1fr))` }}>
        {options.map((o) => {
          const Icon = o.icon;
          const on = o.value === value;
          return (
            <label key={o.value} className={cx('flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-center text-base font-bold transition-base has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus', on ? 'border-primary bg-primary text-white' : 'border-line-strong bg-surface text-ink hover:border-primary')}>
              <input type="radio" name={name} value={o.value} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
              {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Multi-select chip */
export function Chip({ selected, onClick, children, icon: Icon }: { selected: boolean; onClick: () => void; children: ReactNode; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx('inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 text-base font-bold transition-base', selected ? 'border-primary bg-primary-light text-primary-dark' : 'border-line-strong bg-surface text-ink hover:border-primary')}
    >
      {Icon && <Icon className="size-5" aria-hidden />}
      {children}
    </button>
  );
}

export function KeyValue({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{label}</dt>
      <dd className="mt-0.5 break-words text-lg">{children}</dd>
    </div>
  );
}
