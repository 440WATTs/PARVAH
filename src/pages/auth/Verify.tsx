import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Info, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button, Notice } from '../../components/ui';
import { authService, type CodeRequestResult } from '../../services/auth';
import { useApp } from '../../store/app';

interface VerifyState { country: string; phone: string; result: CodeRequestResult }

/** Six single-digit boxes; shown only when a provider actually sent a code. */
function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-bold">{t('verify.enterCode')}</legend>
      <div className="flex gap-2 sm:gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            aria-label={t('verify.digit', { n: i + 1 })}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={value[i] ?? ''}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, '').slice(-1);
              const next = (value.slice(0, i) + d + value.slice(i + 1)).slice(0, 6);
              onChange(next);
              if (d) refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => e.key === 'Backspace' && !value[i] && refs.current[i - 1]?.focus()}
            onPaste={(e) => {
              const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
              if (d) {
                e.preventDefault();
                onChange(d);
              }
            }}
            className="h-16 w-full min-w-0 rounded-xl border-2 border-line-strong bg-surface text-center text-3xl font-bold focus:border-primary focus:outline-none"
          />
        ))}
      </div>
    </fieldset>
  );
}

export default function Verify() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = useLocation().state as VerifyState | null;
  const startSession = useApp((s) => s.startSession);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(state?.result.status === 'sent' ? state.result.resendAfterSec : 0);
  const [result, setResult] = useState(state?.result);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  if (!state) return <Navigate to="/welcome" replace />;
  const shown = `${state.country} ${state.phone.replace(/(\d{5})(\d+)/, '$1 $2')}`;

  const finish = () => {
    startSession(state.country, state.phone);
    navigate('/roles');
  };
  const verify = async () => {
    setBusy(true);
    setError('');
    const r = await authService.verifyCode(state.country, state.phone, code);
    setBusy(false);
    if (r.ok) finish();
    else setError(t('verify.wrongCode'));
  };
  const resend = async () => {
    const r = await authService.requestCode(state.country, state.phone);
    setResult(r);
    if (r.status === 'sent') setWait(r.resendAfterSec);
  };

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <div><Button variant="ghost" size="sm" icon={ChevronLeft} onClick={() => navigate('/welcome')} className="-ml-3 mb-4">{t('common.back')}</Button></div>
        <span className="mb-5 inline-flex size-16 items-center justify-center rounded-2xl bg-primary-light text-primary" aria-hidden><ShieldCheck className="size-9" /></span>
        <h1 className="text-4xl font-bold tracking-tight">{t('verify.title')}</h1>
        <p className="mt-3 text-lg text-ink-2">{t('verify.number')}: <strong className="text-ink">{shown}</strong></p>

        {result?.status === 'sent' ? (
          <div className="mt-8 space-y-5">
            <p className="text-lg">{t('verify.sentTo', { phone: shown })}</p>
            <CodeInput value={code} onChange={setCode} />
            {error && <Notice tone="error">{error}</Notice>}
            <Button size="lg" full loading={busy} disabled={code.length < 6} onClick={verify}>{busy ? t('verify.checking') : t('verify.verify')}</Button>
            {wait > 0 ? <p className="text-center text-ink-2" aria-live="polite">{t('verify.resendIn', { s: wait })}</p> : <Button variant="ghost" full onClick={resend}>{t('verify.resend')}</Button>}
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            <Notice tone="info" icon={Info} title={t('verify.unavailableTitle')}>{t('verify.unavailableBody')}</Notice>
            <Button size="lg" full onClick={finish}>{t('verify.continueDevice')}</Button>
          </div>
        )}
        <Button variant="secondary" full className="mt-3" onClick={() => navigate('/welcome')}>{t('verify.changeNumber')}</Button>
      </div>
    </AuthLayout>
  );
}
