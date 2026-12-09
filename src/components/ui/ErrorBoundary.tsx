import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, RotateCw, TriangleAlert } from 'lucide-react';
import { btn, Button } from './index';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';

function Fallback() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 p-6 text-center">
      <TriangleAlert className="size-14 text-warning" aria-hidden />
      <h1 className="text-3xl font-bold">{t('common.crashTitle')}</h1>
      <p className="text-lg text-ink-2">{t('common.crashBody')}</p>
      <Button size="lg" icon={RotateCw} onClick={() => location.reload()}>{t('common.reload')}</Button>
      {/* Emergency help must survive any app error. */}
      <a href={telHref(EMERGENCY_NUMBERS.emergency)} className={btn('danger', 'lg', true)}><Phone className="size-7" aria-hidden />{t('sos.call112')}</a>
    </div>
  );
}

/** Keeps a render error from blanking the screen. Data is untouched: it lives in IndexedDB. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[PARVAH] render error', error); }
  render() { return this.state.failed ? <Fallback /> : this.props.children; }
}
