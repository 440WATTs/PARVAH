import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, HandHeart, ShieldCheck } from 'lucide-react';
import { SetupLayout } from '../../components/layout/AuthLayout';
import { Badge, Button, Chip, Notice, TextInput, Toggle } from '../../components/ui';
import { SKILLS } from '../../data/options';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import type { VolunteerSkill } from '../../types';

export function VolunteerForm({ onDone, submitLabel }: { onDone: () => void; submitLabel: string }) {
  const { t } = useTranslation();
  const me = useApp((s) => s.volunteers.find((v) => v.id === s.myVolunteerId));
  const phone = useApp((s) => s.session?.phone ?? '');
  const save = useApp((s) => s.saveMyVolunteer);
  const toast = useUi((s) => s.toast);
  const [f, setF] = useState({ name: me?.name ?? '', phone: me?.phone ?? phone, ward: me?.ward ?? '', village: me?.village ?? '', skills: me?.skills ?? ([] as VolunteerSkill[]), available: me?.available ?? true });
  const [err, setErr] = useState('');
  const submit = () => {
    if (!f.name.trim()) return setErr(t('personal.nameError'));
    save({ ...f, name: f.name.trim() });
    toast(t('volunteer.saved'));
    onDone();
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="grid gap-5 sm:grid-cols-2" noValidate>
      <TextInput label={t('volunteer.name')} value={f.name} error={err} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
      <TextInput type="tel" label={t('volunteer.phone')} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <TextInput label={t('volunteer.ward')} value={f.ward} onChange={(e) => setF({ ...f, ward: e.target.value })} />
      <TextInput label={t('volunteer.village')} value={f.village} onChange={(e) => setF({ ...f, village: e.target.value })} />
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-lg font-bold">{t('volunteer.skills')}</legend>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((s) => {
            const on = f.skills.includes(s);
            return <Chip key={s} selected={on} icon={on ? Check : undefined} onClick={() => setF({ ...f, skills: on ? f.skills.filter((x) => x !== s) : [...f.skills, s] })}>{t(`volunteer.skill.${s}`)}</Chip>;
          })}
        </div>
      </fieldset>
      <div className="sm:col-span-2"><Toggle label={t('volunteer.available')} desc={f.available ? t('volunteer.availableOn') : t('volunteer.availableOff')} checked={f.available} onChange={(v) => setF({ ...f, available: v })} /></div>
      <div className="sm:col-span-2">
        <Notice tone={me?.verified ? 'success' : 'warning'} icon={ShieldCheck} title={<>{t('volunteer.verification')} <Badge tone={me?.verified ? 'success' : 'warning'}>{me?.verified ? t('volunteer.verified') : t('incident.unverified')}</Badge></>}>
          {!me?.verified && t('volunteer.pending')}
        </Notice>
      </div>
      <div className="flex justify-end sm:col-span-2"><Button type="submit" size="lg">{submitLabel}</Button></div>
    </form>
  );
}

export default function VolunteerSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <SetupLayout>
      <span className="mb-5 inline-flex size-16 items-center justify-center rounded-2xl bg-info-light text-info" aria-hidden><HandHeart className="size-9" /></span>
      <h1 className="text-4xl font-bold tracking-tight">{t('volunteer.setupTitle')}</h1>
      <p className="mb-8 mt-3 text-lg text-ink-2">{t('volunteer.setupDesc')}</p>
      <VolunteerForm onDone={() => navigate('/volunteer')} submitLabel={t('volunteer.go')} />
    </SetupLayout>
  );
}
