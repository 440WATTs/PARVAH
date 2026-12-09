import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronDown, HeartHandshake, Lock, Smartphone } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { LanguagePills } from '../../components/layout/Menu';
import { Button, Notice, SelectInput, TextInput } from '../../components/ui';
import { COUNTRY_CODES } from '../../data/options';
import { authService } from '../../services/auth';
import { useApp } from '../../store/app';

interface Form { country: string; phone: string }

export default function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startSession = useApp((s) => s.startSession);
  const [mode, setMode] = useState<'signin' | 'create'>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Form>({ defaultValues: { country: '+91', phone: '' } });
  const country = COUNTRY_CODES.find((c) => c.code === watch('country')) ?? COUNTRY_CODES[0];

  const onSubmit = async ({ country: cc, phone }: Form) => {
    setBusy(true);
    setError('');
    const digits = phone.replace(/\D/g, '');
    const res = await authService.requestCode(cc, digits);
    setBusy(false);
    if (res.status === 'error') return setError(t('common.error'));
    navigate('/verify', { state: { country: cc, phone: digits, result: res } });
  };

  const skip = () => {
    startSession(watch('country'));
    navigate('/roles');
  };

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <div className="mb-6 lg:hidden"><LanguagePills /></div>
        <h1 className="text-4xl font-bold tracking-tight">{mode === 'signin' ? t('welcome.title') : t('welcome.createTitle')}</h1>
        <p className="mt-3 text-2xl font-bold text-primary">{t('welcome.subtitle')}</p>
        <p className="mt-3 text-lg text-ink-2">{mode === 'signin' ? t('welcome.body') : t('welcome.createBody')}</p>

        <div className="mt-6 hidden lg:block">
          <p className="mb-2 text-lg font-bold">{t('lang.label')}</p>
          <LanguagePills />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <SelectInput label={t('welcome.country')} {...register('country')}>
              {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </SelectInput>
            <TextInput
              label={t('welcome.phone')}
              hint={t('welcome.phoneHint')}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={14}
              placeholder={country.code === '+91' ? '98765 43210' : ''}
              error={errors.phone?.message}
              {...register('phone', {
                validate: (v) => {
                  const d = v.replace(/\D/g, '');
                  if (!d) return t('welcome.phoneRequired');
                  return country.pattern.test(d) || t('welcome.phoneInvalid', { digits: country.digits });
                },
              })}
            />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" size="lg" full icon={Smartphone} loading={busy}>{t('welcome.continueMobile')}</Button>
          <Button variant="secondary" full onClick={skip} icon={ArrowRight}>{t('welcome.skip')}</Button>
          <p className="text-center text-base text-ink-2">{t('welcome.skipHint')}</p>
        </form>

        <details className="group mt-6 rounded-xl border border-line bg-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 text-lg font-bold">
            {t('welcome.otherWays')}
            <ChevronDown className="size-6 transition-base group-open:rotate-180" aria-hidden />
          </summary>
          <div className="flex gap-3 px-4 pb-4">
            <HeartHandshake className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="font-bold">{t('welcome.familyHelp')}</p>
              <p className="text-ink-2">{t('welcome.familyHelpBody')}</p>
            </div>
          </div>
        </details>

        <p className="mt-6 text-center text-lg">
          {mode === 'signin' ? t('welcome.newHere') : t('welcome.haveAccount')}{' '}
          <button type="button" className="min-h-12 cursor-pointer font-bold text-primary underline underline-offset-4" onClick={() => setMode(mode === 'signin' ? 'create' : 'signin')}>
            {mode === 'signin' ? t('welcome.createAccount') : t('welcome.signIn')}
          </button>
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 text-base text-ink-2">
          <Lock className="size-5" aria-hidden /> {t('welcome.trust')}
        </p>
      </div>
    </AuthLayout>
  );
}
