import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Plus, X } from 'lucide-react';
import { Button, IconButton, Notice, Segmented, SelectInput, TextArea, TextInput, Toggle } from '../ui';
import { Dialog } from '../ui/Dialog';
import { RELATIONSHIPS } from '../../data/options';
import { apptSchema, contactSchema, doctorSchema, medSchema, readingSchema, tr, type ApptForm, type ContactForm, type DoctorForm, type MedForm, type ReadingForm } from '../../lib/schemas';
import { dayKey, toInputDateTime, uid } from '../../lib/time';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import type { Appointment, Doctor, HealthReading, Medication, ReadingType, TrustedContact } from '../../types';

const toNum = (v: unknown) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));

/* ---------------- Medicine ---------------- */
export function MedicineDialog({ open, med, onClose }: { open: boolean; med?: Medication | null; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useApp((s) => s.upsertMedication);
  const doctors = useApp((s) => s.doctors);
  const toast = useUi((s) => s.toast);
  const blank: MedForm = { name: '', strength: '', dosage: '', frequency: 'daily', times: [{ value: '08:00' }], startDate: dayKey(), endDate: '', doctor: '', notes: '' };
  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<MedForm>({ resolver: zodResolver(medSchema), defaultValues: blank });
  const { fields, append, remove } = useFieldArray({ control, name: 'times' });
  useEffect(() => {
    if (open) reset(med ? { ...med, times: med.times.map((value) => ({ value })) } : blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, med]);
  const freq = watch('frequency');
  const submit = (f: MedForm) => {
    save({
      id: med?.id ?? uid(), createdAt: med?.createdAt ?? new Date().toISOString(), ...f,
      times: f.frequency === 'daily' ? [...new Set(f.times.map((x) => x.value).filter(Boolean))].sort() : [],
    });
    toast(t('meds.saved'));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={med ? t('meds.editTitle') : t('meds.add')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={handleSubmit(submit)}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2"><TextInput label={t('meds.name')} error={tr(t, errors.name?.message)} autoFocus {...register('name')} /></div>
        <TextInput label={t('meds.strength')} hint={t('meds.strengthHint')} optional {...register('strength')} />
        <TextInput label={t('meds.dosage')} hint={t('meds.dosageHint')} optional {...register('dosage')} />
        <div className="sm:col-span-2">
          <Segmented label={t('meds.frequency')} value={freq} onChange={(v) => setValue('frequency', v)}
            options={[{ value: 'daily', label: t('meds.freq.daily') }, { value: 'as_needed', label: t('meds.freq.as_needed') }]} />
        </div>
        {freq === 'daily' && (
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-lg font-bold">{t('meds.times')}</legend>
            <div className="flex flex-wrap gap-3">
              {fields.map((f, i) => (
                <div key={f.id} className="flex items-center gap-1">
                  <input type="time" aria-label={`${t('meds.times')} ${i + 1}`} className="min-h-14 rounded-xl border-2 border-line-strong bg-surface px-3 text-lg" {...register(`times.${i}.value`)} />
                  {fields.length > 1 && <IconButton label={t('meds.removeTime')} icon={X} onClick={() => remove(i)} />}
                </div>
              ))}
              {fields.length < 6 && <Button variant="soft" size="sm" icon={Plus} onClick={() => append({ value: '' })}>{t('meds.addTime')}</Button>}
            </div>
            {errors.times && <p className="mt-2 font-bold text-error" role="alert">{tr(t, errors.times.message ?? errors.times.root?.message)}</p>}
          </fieldset>
        )}
        <TextInput type="date" label={t('meds.startDate')} optional {...register('startDate')} />
        <TextInput type="date" label={t('meds.endDate')} hint={t('meds.endHint')} optional {...register('endDate')} />
        <TextInput label={t('meds.doctor')} optional list="doctor-names" {...register('doctor')} />
        <datalist id="doctor-names">{doctors.map((d) => <option key={d.id} value={d.name} />)}</datalist>
        <div className="sm:col-span-2"><TextArea label={t('meds.notes')} optional {...register('notes')} /></div>
        <div className="sm:col-span-2"><Notice tone="info">{t('meds.disclaimer')}</Notice></div>
      </form>
    </Dialog>
  );
}

/* ---------------- Trusted contact ---------------- */
export function ContactDialog({ open, contact, onClose }: { open: boolean; contact?: TrustedContact | null; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useApp((s) => s.upsertContact);
  const count = useApp((s) => s.contacts.length);
  const toast = useUi((s) => s.toast);
  const blank: ContactForm = { name: '', relationship: 'daughter', phone: '', altPhone: '', location: '', priority: count === 0 ? 'primary' : 'other', channel: 'call', isEmergency: true };
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<ContactForm>({ resolver: zodResolver(contactSchema), defaultValues: blank });
  useEffect(() => {
    if (open) reset(contact ?? blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contact]);
  const submit = (f: ContactForm) => {
    save({ id: contact?.id ?? uid(), ...f });
    toast(t('circle.saved'));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={contact ? t('circle.editTitle') : t('circle.add')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={handleSubmit(submit)}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate>
        <TextInput label={t('circle.name')} error={tr(t, errors.name?.message)} autoFocus {...register('name')} />
        <SelectInput label={t('circle.relationship')} {...register('relationship')}>
          {RELATIONSHIPS.map((r) => <option key={r} value={r}>{t(`circle.rel.${r}`)}</option>)}
        </SelectInput>
        <TextInput type="tel" inputMode="tel" label={t('circle.phone')} error={tr(t, errors.phone?.message)} {...register('phone')} />
        <TextInput type="tel" inputMode="tel" label={t('circle.altPhone')} optional error={tr(t, errors.altPhone?.message)} {...register('altPhone')} />
        <TextInput label={t('circle.location')} optional {...register('location')} />
        <SelectInput label={t('circle.channel')} {...register('channel')}>
          {(['call', 'sms', 'whatsapp', 'app'] as const).map((c) => <option key={c} value={c}>{t(`circle.channels.${c}`)}</option>)}
        </SelectInput>
        <div className="sm:col-span-2">
          <Segmented label={t('circle.priority')} value={watch('priority')} onChange={(v) => setValue('priority', v)}
            options={(['primary', 'backup', 'other'] as const).map((p) => ({ value: p, label: t(`circle.priorities.${p}`) }))} />
        </div>
        <div className="sm:col-span-2">
          <Toggle label={t('circle.emergency')} desc={t('circle.emergencyHint')} checked={watch('isEmergency')} onChange={(v) => setValue('isEmergency', v)} />
        </div>
        <div className="sm:col-span-2"><Notice tone="info">{t('circle.notInvited')}</Notice></div>
      </form>
    </Dialog>
  );
}

/* ---------------- Doctor ---------------- */
export function DoctorDialog({ open, doctor, onClose }: { open: boolean; doctor?: Doctor | null; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useApp((s) => s.upsertDoctor);
  const toast = useUi((s) => s.toast);
  const blank: DoctorForm = { name: '', specialty: '', clinic: '', phc: '', phone: '', address: '', nextAppointment: '', notes: '' };
  const { register, handleSubmit, reset, formState: { errors } } = useForm<DoctorForm>({ resolver: zodResolver(doctorSchema), defaultValues: blank });
  useEffect(() => {
    if (open) reset(doctor ?? blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, doctor]);
  const submit = (f: DoctorForm) => {
    save({ id: doctor?.id ?? uid(), ...f });
    toast(t('doctors.saved'));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={doctor ? t('doctors.editTitle') : t('doctors.add')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={handleSubmit(submit)}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate>
        <TextInput label={t('doctors.name')} error={tr(t, errors.name?.message)} autoFocus {...register('name')} />
        <TextInput label={t('doctors.specialty')} hint={t('doctors.specialtyHint')} optional {...register('specialty')} />
        <TextInput label={t('doctors.clinic')} optional {...register('clinic')} />
        <TextInput label={t('doctors.phc')} optional {...register('phc')} />
        <TextInput type="tel" inputMode="tel" label={t('doctors.phone')} optional error={tr(t, errors.phone?.message)} {...register('phone')} />
        <TextInput type="datetime-local" label={t('doctors.nextAppointment')} optional {...register('nextAppointment')} />
        <div className="sm:col-span-2"><TextInput label={t('doctors.address')} optional {...register('address')} /></div>
        <div className="sm:col-span-2"><TextArea label={t('doctors.notes')} optional {...register('notes')} /></div>
      </form>
    </Dialog>
  );
}

/* ---------------- Appointment ---------------- */
export function AppointmentDialog({ open, appt, reschedule, onClose }: { open: boolean; appt?: Appointment | null; reschedule?: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useApp((s) => s.upsertAppointment);
  const doctors = useApp((s) => s.doctors);
  const toast = useUi((s) => s.toast);
  const blank: ApptForm = { doctorName: '', clinic: '', phone: '', datetime: '', notes: '', instructions: '', documents: '', reminder: 'day_before' };
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ApptForm>({ resolver: zodResolver(apptSchema), defaultValues: blank });
  useEffect(() => {
    if (open) reset(appt ?? blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, appt]);
  const pickDoctor = (id: string) => {
    const d = doctors.find((x) => x.id === id);
    if (!d) return;
    setValue('doctorName', d.name, { shouldValidate: true });
    setValue('clinic', d.clinic || d.phc);
    setValue('phone', d.phone);
  };
  const submit = (f: ApptForm) => {
    save({ id: appt?.id ?? uid(), status: 'scheduled', ...f });
    toast(t('appt.saved'));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={reschedule ? t('appt.rescheduleTitle') : appt ? t('appt.editTitle') : t('appt.add')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={handleSubmit(submit)}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate>
        {reschedule ? (
          <div className="sm:col-span-2"><TextInput type="datetime-local" label={t('appt.dateTime')} error={tr(t, errors.datetime?.message)} autoFocus {...register('datetime')} /></div>
        ) : (
          <>
            {doctors.length > 0 && (
              <div className="sm:col-span-2">
                <SelectInput label={t('appt.chooseDoctor')} optional defaultValue="" onChange={(e) => pickDoctor(e.target.value)}>
                  <option value="">{t('common.select')}</option>
                  {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}{d.specialty ? ` — ${d.specialty}` : ''}</option>)}
                </SelectInput>
              </div>
            )}
            <TextInput label={t('appt.orType')} error={tr(t, errors.doctorName?.message)} {...register('doctorName')} />
            <TextInput label={t('appt.clinic')} optional {...register('clinic')} />
            <TextInput type="datetime-local" label={t('appt.dateTime')} error={tr(t, errors.datetime?.message)} min={toInputDateTime(new Date(Date.now() - 86400000))} {...register('datetime')} />
            <TextInput type="tel" inputMode="tel" label={t('appt.phone')} optional error={tr(t, errors.phone?.message)} {...register('phone')} />
            <div className="sm:col-span-2"><TextArea label={t('appt.instructions')} optional {...register('instructions')} /></div>
            <TextInput label={t('appt.documents')} hint={t('appt.documentsHint')} optional {...register('documents')} />
            <SelectInput label={t('appt.reminder')} hint={t('appt.reminderNote')} {...register('reminder')}>
              {(['none', 'day_before', 'same_day'] as const).map((r) => <option key={r} value={r}>{t(`appt.reminders.${r}`)}</option>)}
            </SelectInput>
            <div className="sm:col-span-2"><TextArea label={t('appt.notes')} optional {...register('notes')} /></div>
          </>
        )}
      </form>
    </Dialog>
  );
}

/* ---------------- Health reading ---------------- */
export const READING_CONTEXTS: Record<ReadingType, string[]> = {
  bp: ['resting', 'after_activity', 'morning', 'evening'],
  sugar: ['fasting', 'after_meal', 'random'],
  weight: ['morning', 'evening'],
};
export const DEFAULT_UNIT: Record<ReadingType, string> = { bp: 'mmHg', sugar: 'mg/dL', weight: 'kg' };

export function ReadingDialog({ open, reading, initialType = 'bp', onClose }: { open: boolean; reading?: HealthReading | null; initialType?: ReadingType; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useApp((s) => s.upsertReading);
  const isFamily = useApp((s) => s.activeRole === 'family');
  const toast = useUi((s) => s.toast);
  const blank = (type: ReadingType): ReadingForm => ({
    type, unit: DEFAULT_UNIT[type], context: READING_CONTEXTS[type][0], at: toInputDateTime(), recordedBy: isFamily ? 'family' : 'self', notes: '',
  });
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<ReadingForm>({ resolver: zodResolver(readingSchema), defaultValues: blank(initialType) });
  useEffect(() => {
    if (open) reset(reading ? { ...reading, at: toInputDateTime(reading.at) } : blank(initialType));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reading, initialType]);
  const type = watch('type');
  const numOpts = { setValueAs: toNum };
  const submit = (f: ReadingForm) => {
    save({ id: reading?.id ?? uid(), ...f, at: new Date(f.at).toISOString() });
    toast(t('health.saved'));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={reading ? t('health.editTitle') : t('health.add')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={handleSubmit(submit)}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit(submit)} className="grid gap-5 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <Segmented label={t('health.type')} value={type}
            onChange={(v) => { setValue('type', v); setValue('unit', DEFAULT_UNIT[v]); setValue('context', READING_CONTEXTS[v][0]); }}
            options={(['bp', 'sugar', 'weight'] as const).map((x) => ({ value: x, label: t(`health.types.${x}`) }))} />
        </div>
        {type === 'bp' ? (
          <>
            <TextInput type="number" inputMode="numeric" label={`${t('health.systolic')} (mmHg)`} error={tr(t, errors.systolic?.message)} {...register('systolic', numOpts)} />
            <TextInput type="number" inputMode="numeric" label={`${t('health.diastolic')} (mmHg)`} error={tr(t, errors.diastolic?.message)} {...register('diastolic', numOpts)} />
            <TextInput type="number" inputMode="numeric" label={`${t('health.pulse')} (/min)`} optional error={tr(t, errors.pulse?.message)} {...register('pulse', numOpts)} />
          </>
        ) : (
          <>
            <TextInput type="number" inputMode="decimal" step="0.1" label={t('health.value')} error={tr(t, errors.value?.message)} {...register('value', numOpts)} />
            {type === 'sugar' ? (
              <SelectInput label={t('health.unit')} {...register('unit')}>
                <option value="mg/dL">mg/dL</option>
                <option value="mmol/L">mmol/L</option>
              </SelectInput>
            ) : (
              <TextInput label={t('health.unit')} value="kg" readOnly />
            )}
          </>
        )}
        <SelectInput label={t('health.context')} {...register('context')}>
          {READING_CONTEXTS[type].map((c) => <option key={c} value={c}>{t(`health.contexts.${c}`)}</option>)}
        </SelectInput>
        <TextInput type="datetime-local" label={t('health.dateTime')} max={toInputDateTime()} error={tr(t, errors.at?.message)} {...register('at')} />
        <SelectInput label={t('health.recordedBy')} {...register('recordedBy')}>
          {(['self', 'family', 'health_worker'] as const).map((r) => <option key={r} value={r}>{t(`health.recorders.${r}`)}</option>)}
        </SelectInput>
        <div className="sm:col-span-2"><TextArea label={t('health.notes')} optional {...register('notes')} /></div>
      </form>
    </Dialog>
  );
}
