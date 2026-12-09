import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronLeft, Lock, PartyPopper, Plus, ShieldCheck, X } from 'lucide-react';
import { SetupLayout } from '../../components/layout/AuthLayout';
import { Badge, Button, Chip, cx, Notice, Segmented, SelectInput, TextArea, TextInput, Toggle } from '../../components/ui';
import { ContactManager, DoctorManager, MedicineManager } from '../../components/care/cards';
import { BLOOD_GROUPS, CONDITIONS, NO_CONDITIONS, PREFER_NOT } from '../../data/options';
import { useApp } from '../../store/app';
import { profileCompletion } from '../../store/selectors';
import { usePrefs } from '../../store/prefs';
import type { ConsentKey, SeniorProfile } from '../../types';

const TOTAL = 7;
export const SHARE_CONSENTS: ConsentKey[] = ['familyHealth', 'familyMeds', 'familyReadings', 'volunteerLocation', 'volunteerMobility'];

export function ProgressIndicator({ step }: { step: number }) {
  const { t } = useTranslation();
  const { done, skipped } = useApp((s) => s.onboarding);
  return (
    <nav aria-label={t('onboarding.progress', { n: step, total: TOTAL })} className="mb-8">
      <p className="mb-3 text-lg font-bold text-primary">{t('onboarding.progress', { n: step, total: TOTAL })}</p>
      <ol className="flex gap-1.5">
        {Array.from({ length: TOTAL }, (_, i) => i + 1).map((n) => (
          <li key={n} className="flex-1">
            <span className={cx('block h-2.5 rounded-full', n === step ? 'bg-primary' : done.includes(n) ? 'bg-primary/60' : skipped.includes(n) ? 'bg-warning/40' : 'bg-line')} />
            <span className={cx('mt-2 hidden text-sm md:block', n === step ? 'font-bold text-ink' : 'text-ink-2')} aria-current={n === step ? 'step' : undefined}>
              {t(`onboarding.stepNames.${n}`)}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ---------- Step 1 ---------- */
type PersonalForm = Pick<SeniorProfile, 'fullName' | 'preferredName' | 'dob' | 'gender' | 'language' | 'village' | 'ward' | 'address'> & { age?: number };

function PersonalStep({ onValid }: { onValid: (fn: (() => Promise<boolean>) | null) => void }) {
  const { t } = useTranslation();
  const senior = useApp((s) => s.senior);
  const update = useApp((s) => s.updateSenior);
  const setLang = usePrefs((s) => s.set);
  const { register, watch, trigger, formState: { errors } } = useForm<PersonalForm>({ defaultValues: { ...senior }, mode: 'onBlur' });
  // Autosave every change so nothing is lost if the person leaves.
  useEffect(() => {
    const sub = watch((v) => update({ ...v, age: v.age ? Number(v.age) : undefined } as Partial<SeniorProfile>));
    return () => sub.unsubscribe();
  }, [watch, update]);
  useEffect(() => {
    onValid(() => trigger());
    return () => onValid(null);
  }, [onValid, trigger]);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextInput label={t('personal.fullName')} autoComplete="name" error={errors.fullName?.message} {...register('fullName', { validate: (v) => !!v.trim() || t('personal.nameError') })} />
      <TextInput label={t('personal.preferredName')} hint={t('personal.preferredHint')} optional {...register('preferredName')} />
      <TextInput type="number" inputMode="numeric" label={t('personal.age')} optional error={errors.age?.message}
        {...register('age', { validate: (v) => v === undefined || String(v) === '' || (Number(v) >= 18 && Number(v) <= 120) || t('personal.ageError') })} />
      <TextInput type="date" label={t('personal.dob')} optional max={new Date().toISOString().slice(0, 10)} {...register('dob')} />
      <SelectInput label={t('personal.gender')} optional {...register('gender')}>
        <option value="">{t('common.select')}</option>
        {(['female', 'male', 'other', 'prefer_not'] as const).map((g) => <option key={g} value={g}>{t(`personal.genders.${g}`)}</option>)}
      </SelectInput>
      <SelectInput label={t('personal.language')} {...register('language', { onChange: (e) => setLang({ language: e.target.value }) })}>
        {(['en', 'hi', 'ne'] as const).map((l) => <option key={l} value={l} lang={l}>{t(`lang.${l}`)}</option>)}
      </SelectInput>
      <TextInput label={t('personal.village')} {...register('village')} />
      <TextInput label={t('personal.ward')} optional {...register('ward')} />
      <div className="sm:col-span-2"><TextInput label={t('personal.address')} hint={t('personal.addressHint')} optional {...register('address')} /></div>
    </div>
  );
}

/* ---------- Step 2 ---------- */
function HealthStep() {
  const { t } = useTranslation();
  const s = useApp((x) => x.senior);
  const update = useApp((x) => x.updateSenior);
  const [custom, setCustom] = useState('');
  const toggle = (c: string) => {
    const exclusive = c === NO_CONDITIONS || c === PREFER_NOT;
    const has = s.conditions.includes(c);
    const next = has ? s.conditions.filter((x) => x !== c) : exclusive ? [c] : [...s.conditions.filter((x) => x !== NO_CONDITIONS && x !== PREFER_NOT), c];
    update({ conditions: next, customConditions: exclusive && !has ? [] : s.customConditions });
  };
  const addCustom = () => {
    const v = custom.trim();
    if (!v) return;
    update({ customConditions: [...new Set([...s.customConditions, v])], conditions: s.conditions.filter((x) => x !== NO_CONDITIONS && x !== PREFER_NOT) });
    setCustom('');
  };
  return (
    <div className="space-y-6">
      <Notice tone="primary" icon={Lock} title={t('healthInfo.privacyTitle')}>{t('healthInfo.privacyBody')}</Notice>
      <fieldset>
        <legend className="text-lg font-bold">{t('healthInfo.conditions')}</legend>
        <p className="mb-3 text-base text-ink-2">{t('healthInfo.conditionsHint')}</p>
        <div className="flex flex-wrap gap-2">
          {[...CONDITIONS, NO_CONDITIONS, PREFER_NOT].map((c) => (
            <Chip key={c} selected={s.conditions.includes(c)} onClick={() => toggle(c)} icon={s.conditions.includes(c) ? Check : undefined}>{t(`healthInfo.c.${c}`)}</Chip>
          ))}
          {s.customConditions.map((c) => (
            <Chip key={c} selected onClick={() => update({ customConditions: s.customConditions.filter((x) => x !== c) })} icon={X}>{c}</Chip>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <TextInput label={t('healthInfo.other')} placeholder={t('healthInfo.otherPlaceholder')} value={custom} onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} />
          </div>
          <Button variant="secondary" icon={Plus} onClick={addCustom}>{t('healthInfo.addCustom')}</Button>
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput label={t('healthInfo.allergies')} hint={t('healthInfo.allergiesHint')} optional value={s.allergies} onChange={(e) => update({ allergies: e.target.value })} />
        <SelectInput label={t('healthInfo.bloodGroup')} optional value={s.bloodGroup} onChange={(e) => update({ bloodGroup: e.target.value })}>
          <option value="">{t('healthInfo.unknownBlood')}</option>
          {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
        </SelectInput>
        <TextInput label={t('healthInfo.mobilityNeeds')} hint={t('healthInfo.mobilityHint')} optional value={s.mobilityNeeds} onChange={(e) => update({ mobilityNeeds: e.target.value })} />
        <TextInput label={t('healthInfo.emergencyInstructions')} hint={t('healthInfo.emergencyHint')} optional value={s.emergencyInstructions} onChange={(e) => update({ emergencyInstructions: e.target.value })} />
        <div className="sm:col-span-2"><TextArea label={t('healthInfo.medicalNotes')} optional value={s.medicalNotes} onChange={(e) => update({ medicalNotes: e.target.value })} /></div>
      </div>
    </div>
  );
}

/* ---------- Step 6 ---------- */
export function SafetyFields() {
  const { t } = useTranslation();
  const safety = useApp((s) => s.safety);
  const contacts = useApp((s) => s.contacts);
  const update = useApp((s) => s.updateSafety);
  const setPriority = useApp((s) => s.setContactPriority);
  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput type="time" label={t('safetySettings.checkinTime')} hint={t('safetySettings.checkinHint')} value={safety.checkinTime} onChange={(e) => e.target.value && update({ checkinTime: e.target.value })} />
        <SelectInput label={t('safetySettings.grace')} hint={t('safetySettings.graceHint')} value={safety.graceMinutes} onChange={(e) => update({ graceMinutes: Number(e.target.value) })}>
          {[30, 60, 120, 180].map((m) => <option key={m} value={m}>{m < 60 ? t('safetySettings.graceOpt', { count: m }) : t('safetySettings.graceHours', { count: m / 60 })}</option>)}
        </SelectInput>
      </div>
      <Segmented label={t('safetySettings.reminder')} value={safety.reminder} onChange={(v) => update({ reminder: v })}
        options={(['voice', 'sound', 'silent'] as const).map((r) => ({ value: r, label: t(`safetySettings.reminders.${r}`) }))} />
      <p className="-mt-3 text-base text-ink-2">{t('safetySettings.reminderNote')}</p>
      {contacts.length ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectInput label={t('safetySettings.primary')} value={safety.primaryContactId} onChange={(e) => e.target.value && setPriority(e.target.value, 'primary')}>
            <option value="">{t('safetySettings.choose')}</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name} — {t(`circle.rel.${c.relationship}`)}</option>)}
          </SelectInput>
          <SelectInput label={t('safetySettings.backup')} optional value={safety.backupContactId} onChange={(e) => e.target.value && setPriority(e.target.value, 'backup')}>
            <option value="">{t('safetySettings.choose')}</option>
            {contacts.filter((c) => c.id !== safety.primaryContactId).map((c) => <option key={c.id} value={c.id}>{c.name} — {t(`circle.rel.${c.relationship}`)}</option>)}
          </SelectInput>
        </div>
      ) : (
        <Notice tone="neutral">{t('safetySettings.noContacts')}</Notice>
      )}
      <Segmented label={t('safetySettings.emergencyCall')} value={safety.emergencyCall} onChange={(v) => update({ emergencyCall: v })}
        options={[{ value: '112', label: t('safetySettings.emergencyOpts.112') }, { value: 'primary', label: t('safetySettings.emergencyOpts.primary') }]} />
      <Toggle label={t('safetySettings.voiceAssist')} desc={t('safetySettings.voiceAssistHint')} checked={safety.voiceAssist} onChange={(v) => update({ voiceAssist: v })} />
      <Notice tone="info" icon={ShieldCheck}>{t('safetySettings.missedNote')}</Notice>
    </div>
  );
}

/* ---------- Step 7 ---------- */
export function ConsentFields({ readOnly }: { readOnly?: boolean }) {
  const { t } = useTranslation();
  const consents = useApp((s) => s.consents);
  const setConsent = useApp((s) => s.setConsent);
  return (
    <div className="space-y-4">
      {SHARE_CONSENTS.map((k) => (
        <Toggle key={k} disabled={readOnly} label={t(`privacy.items.${k}.title`)} desc={t(`privacy.items.${k}.desc`)} checked={!!consents[k]?.granted} onChange={(v) => setConsent(k, v)} />
      ))}
    </div>
  );
}

function PrivacyStep() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="text-xl font-bold">{t('privacy.storedTitle')}</h2>
        <p className="mt-2 text-lg text-ink-2">{t('privacy.storedBody')}</p>
        <p className="mt-3 text-lg">{t('privacy.alwaysShared')}</p>
      </div>
      <ConsentFields />
      <Notice tone="primary" icon={Lock}>{t('privacy.volunteersNever')}</Notice>
      <ul className="list-disc space-y-1 pl-6 text-lg text-ink-2">
        <li>{t('privacy.changeLater')}</li>
        <li>{t('privacy.removeInfo')}</li>
      </ul>
    </div>
  );
}

/* ---------- Finish ---------- */
function FinishStep() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = useApp();
  const finish = useApp((s) => s.finishOnboarding);
  const { count, total, sections } = profileCompletion(state);
  return (
    <div className="text-center animate-fade-up">
      <span className="mx-auto mb-6 inline-flex size-24 items-center justify-center rounded-full bg-primary-light text-primary" aria-hidden><PartyPopper className="size-12" /></span>
      <h1 className="text-4xl font-bold">{t('onboarding.finishTitle')}</h1>
      <p className="mt-3 text-xl text-ink-2">{t('onboarding.finishBody')}</p>
      <ul className="mx-auto mt-8 grid max-w-xl gap-2 text-left sm:grid-cols-2">
        {sections.map((s) => (
          <li key={s.key} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            {s.done ? <Check className="size-6 text-success" aria-hidden /> : <span className="size-6 rounded-full border-2 border-line-strong" aria-hidden />}
            <span className="text-lg">{t(`profile.sections.${s.key}`)}</span>
            <span className="sr-only">{s.done ? t('profile.complete') : t('profile.incomplete')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-lg text-ink-2">{count === total ? t('onboarding.finishAllDone') : t('onboarding.finishSkipped', { count: total - count })}</p>
      <Button size="lg" className="mt-8" onClick={() => { finish(); navigate('/senior'); }}>{t('onboarding.finishGo')}</Button>
    </div>
  );
}

export default function Onboarding() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromProfile = params.get('from') === 'profile';
  const step = Number(useParams().step);
  const markStep = useApp((s) => s.markStep);
  const setLastStep = useApp((s) => s.setLastStep);
  const setConsent = useApp((s) => s.setConsent);
  const validator = useRef<(() => Promise<boolean>) | null>(null);
  const registerValidator = useCallback((fn: (() => Promise<boolean>) | null) => {
    validator.current = fn;
  }, []);

  useEffect(() => {
    if (step >= 1 && step <= TOTAL + 1 && !fromProfile) setLastStep(step);
    window.scrollTo(0, 0);
  }, [step, fromProfile, setLastStep]);

  if (!(step >= 1 && step <= TOTAL + 1)) return <Navigate to="/onboarding/1" replace />;
  if (step === TOTAL + 1) return <SetupLayout><FinishStep /></SetupLayout>;

  const go = (n: number) => navigate(fromProfile ? '/senior/profile' : n < 1 ? '/roles' : `/onboarding/${n}`);
  const next = async () => {
    if (validator.current && !(await validator.current())) return;
    if (step === 7) {
      const c = useApp.getState().consents;
      SHARE_CONSENTS.forEach((k) => !c[k] && setConsent(k, false)); // record explicit "not allowed" choices
    }
    markStep(step, 'done');
    go(step + 1);
  };
  const skip = () => {
    markStep(step, 'skipped');
    go(step + 1);
  };

  const body = {
    1: <PersonalStep onValid={registerValidator} />,
    2: <HealthStep />,
    3: <MedicineManager compact />,
    4: <ContactManager compact />,
    5: <DoctorManager compact />,
    6: <SafetyFields />,
    7: <PrivacyStep />,
  }[step];

  return (
    <SetupLayout aside={!fromProfile && <Button variant="ghost" size="sm" onClick={() => navigate('/senior')}>{t('onboarding.finishLater')}</Button>}>
      {!fromProfile && <ProgressIndicator step={step} />}
      <div className="animate-fade-up" key={step}>
        <h1 className="text-4xl font-bold tracking-tight">{t(`onboarding.s${step}.title`)}</h1>
        <p className="mt-3 text-lg text-ink-2">{t(`onboarding.s${step}.desc`)}</p>
        {step === 3 && <p className="mt-3"><Badge tone="info">{t('meds.disclaimer')}</Badge></p>}
        <div className="mt-8">{body}</div>
      </div>
      <div className="mt-10 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
        <Button variant="ghost" icon={ChevronLeft} onClick={() => go(step - 1)}>{t('common.back')}</Button>
        <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row">
          {!fromProfile && <Button variant="secondary" onClick={skip}>{t('common.skip')}</Button>}
          <Button size="lg" onClick={next}>{fromProfile ? t('onboarding.returnProfile') : t('common.continue')}</Button>
        </div>
      </div>
      {!fromProfile && <p className="mt-4 text-center text-base text-ink-2 sm:text-right">{t('onboarding.autosave')}</p>}
    </SetupLayout>
  );
}
