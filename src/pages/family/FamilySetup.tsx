import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HeartHandshake } from 'lucide-react';
import { SetupLayout } from '../../components/layout/AuthLayout';
import { Button, SelectInput, TextInput } from '../../components/ui';
import { RELATIONSHIPS } from '../../data/options';
import { useApp } from '../../store/app';
import type { CaregiverProfile } from '../../types';

export default function FamilySetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const family = useApp((s) => s.family);
  const save = useApp((s) => s.saveFamily);
  const phone = useApp((s) => s.session?.phone ?? '');
  const { register, handleSubmit, formState: { errors } } = useForm<CaregiverProfile>({
    defaultValues: family ?? { name: '', relationship: '', phone, location: '' },
  });
  const submit = (f: CaregiverProfile) => {
    save(f);
    navigate('/family');
  };
  return (
    <SetupLayout>
      <span className="mb-5 inline-flex size-16 items-center justify-center rounded-2xl bg-warning-light text-warning" aria-hidden><HeartHandshake className="size-9" /></span>
      <h1 className="text-4xl font-bold tracking-tight">{t('family.setupTitle')}</h1>
      <p className="mt-3 text-lg text-ink-2">{t('family.setupDesc')}</p>
      <form onSubmit={handleSubmit(submit)} className="mt-8 grid gap-5 sm:grid-cols-2" noValidate>
        <TextInput label={t('family.name')} autoComplete="name" error={errors.name?.message} {...register('name', { validate: (v) => !!v.trim() || t('personal.nameError') })} />
        <SelectInput label={t('family.relationship')} {...register('relationship')}>
          <option value="">{t('common.select')}</option>
          {RELATIONSHIPS.map((r) => <option key={r} value={r}>{t(`circle.rel.${r}`)}</option>)}
        </SelectInput>
        <TextInput type="tel" label={t('family.phone')} optional {...register('phone')} />
        <TextInput label={t('family.location')} optional {...register('location')} />
        <div className="flex flex-col-reverse gap-3 pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => { if (!family) save({ name: '', relationship: '', phone, location: '' }); navigate('/family'); }}>{t('common.skip')}</Button>
          <Button type="submit" size="lg">{t('family.go')}</Button>
        </div>
      </form>
    </SetupLayout>
  );
}
