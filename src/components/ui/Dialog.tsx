import { useEffect, useRef, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, cx, IconButton } from './index';
import { useUi } from '../../store/prefs';

/** Modal built on the native <dialog>: focus trap, Esc to close and inert background come for free. */
export function Dialog({ open, onClose, title, children, footer, size = 'md', tone }: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg';
  tone?: 'error';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useTranslation();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // Put the cursor in the first field so typing starts immediately.
      d.querySelector<HTMLElement>('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-full p-3 sm:p-6"
      style={{ maxWidth: size === 'lg' ? '48rem' : '36rem' }}
      aria-labelledby="dlg-title"
    >
      {open && (
        <div className={cx('card flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden animate-fade-up', tone === 'error' && 'border-error border-2')}>
          <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
            <h2 id="dlg-title" className="pt-2 text-2xl font-bold">{title}</h2>
            <IconButton label={t('common.close')} icon={X} onClick={onClose} />
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line bg-bg px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/* ---------- Promise-based confirmation, rendered once by <ConfirmHost/> ---------- */
interface ConfirmReq {
  title: string;
  body?: string;
  confirmLabel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}
const useConfirmStore = create<{ req: ConfirmReq | null; set: (r: ConfirmReq | null) => void }>()((set) => ({ req: null, set: (req) => set({ req }) }));

export const confirmAction = (opts: Omit<ConfirmReq, 'resolve'>) =>
  new Promise<boolean>((resolve) => useConfirmStore.getState().set({ ...opts, resolve }));

export function ConfirmHost() {
  const { req, set } = useConfirmStore();
  const { t } = useTranslation();
  const finish = (ok: boolean) => {
    req?.resolve(ok);
    set(null);
  };
  return (
    <Dialog
      open={!!req}
      onClose={() => finish(false)}
      title={req?.title ?? ''}
      footer={
        <>
          <Button variant="secondary" onClick={() => finish(false)}>{t('common.cancel')}</Button>
          <Button variant={req?.danger ? 'danger' : 'primary'} onClick={() => finish(true)}>{req?.confirmLabel ?? t('common.confirm')}</Button>
        </>
      }
    >
      {req?.body && <p className="text-lg text-ink-2">{req.body}</p>}
    </Dialog>
  );
}

/* ---------- Toasts ---------- */
export function ToastHost() {
  const { toasts, dismiss } = useUi();
  const { t } = useTranslation();
  const icons = { success: CircleCheck, info: Info, warning: TriangleAlert, error: CircleAlert };
  const colors = { success: 'border-success', info: 'border-info', warning: 'border-warning', error: 'border-error' };
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-3 lg:bottom-6" aria-live="polite" role="status">
      {toasts.map((x) => {
        const Icon = icons[x.tone];
        return (
          <div key={x.id} className={cx('pointer-events-auto card flex w-full max-w-lg items-center gap-3 border-l-8 py-3 pl-4 pr-2 animate-fade-up', colors[x.tone])}>
            <Icon className="size-6 shrink-0 text-ink" aria-hidden />
            <p className="flex-1 text-lg font-bold">{x.message}</p>
            <IconButton label={t('common.close')} icon={X} onClick={() => dismiss(x.id)} />
          </div>
        );
      })}
    </div>
  );
}

/** Simple local open/close state helper */
export const useDisclosure = <T,>(initial: T | null = null) => {
  const [value, setValue] = useState<T | null>(initial);
  return { value, open: (v: T) => setValue(v), close: () => setValue(null), isOpen: value !== null };
};
