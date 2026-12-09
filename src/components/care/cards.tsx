import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlarmClock, CalendarCheck, CalendarClock, Check, CircleCheck, Clock, CloudUpload, FileText, Hospital, MapPin, Pencil, Phone, Pill, Plus,
  Repeat, Star, Stethoscope, Trash2, Users, X,
} from 'lucide-react';
import { Avatar, Badge, Button, btn, Card, cx, EmptyState, IconButton, SelectInput } from '../ui';
import { confirmAction, Dialog, useDisclosure } from '../ui/Dialog';
import { AppointmentDialog, ContactDialog, DoctorDialog, MedicineDialog } from './forms';
import { SKIP_REASONS } from '../../data/options';
import { telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import type { Dose } from '../../store/selectors';
import { useLang } from '../../lib/hooks';
import { fmtDate, fmtDateTime, fmtHHMM, fmtNumber, fmtRelative, fmtTime, fmtWeekday } from '../../lib/time';
import type { ActivityItem, Appointment, Doctor, DoseStatus, HealthReading, Language, Medication, TrustedContact } from '../../types';

export const PendingBadge = ({ sync }: { sync: 'synced' | 'pending' }) => {
  const { t } = useTranslation();
  return sync === 'pending' ? <Badge tone="warning" icon={CloudUpload}>{t('common.pending')}</Badge> : null;
};

export const formatReading = (r: HealthReading, lang: Language) =>
  r.type === 'bp'
    ? `${fmtNumber(r.systolic ?? 0, lang)}/${fmtNumber(r.diastolic ?? 0, lang)} mmHg${r.pulse ? ` · ${fmtNumber(r.pulse, lang)} /min` : ''}`
    : `${fmtNumber(r.value ?? 0, lang, 1)} ${r.unit}`;

const DOSE_TONE: Record<DoseStatus, 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'primary'> = {
  upcoming: 'neutral', due: 'primary', taken: 'success', snoozed: 'info', skipped: 'warning', not_confirmed: 'neutral',
};

/* ---------------- Medicines ---------------- */
export function DoseRow({ dose, day }: { dose: Dose; day: string }) {
  const { t } = useTranslation();
  const lang = useLang();
  const log = useApp((s) => s.logDose);
  const toast = useUi((s) => s.toast);
  const [skipOpen, setSkipOpen] = useState(false);
  const [reason, setReason] = useState<string>(SKIP_REASONS[0]);
  const { med, time, status } = dose;
  const actionable = status === 'due' || status === 'upcoming' || status === 'not_confirmed' || status === 'snoozed';
  return (
    <li className={cx('rounded-2xl border p-5', status === 'due' ? 'border-primary border-2 bg-primary-light/50' : 'border-line bg-surface')}>
      <div className="flex flex-wrap items-start gap-4">
        <span className={cx('inline-flex size-14 shrink-0 items-center justify-center rounded-2xl', status === 'taken' ? 'bg-success-light text-success' : 'bg-primary-light text-primary')} aria-hidden>
          {status === 'taken' ? <Check className="size-7" /> : <Pill className="size-7" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-2xl font-bold">{med.name}</p>
            {med.strength && <span className="text-lg text-ink-2">{med.strength}</span>}
          </div>
          {med.dosage && <p className="text-lg text-ink-2">{med.dosage}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-2 text-lg font-bold">
            <Clock className="size-5" aria-hidden /> {fmtHHMM(time, lang)}
            <Badge tone={DOSE_TONE[status]}>{t(`meds.status.${status}`)}</Badge>
            {dose.log?.sync === 'pending' && <PendingBadge sync="pending" />}
          </p>
          {status === 'snoozed' && dose.log?.snoozeUntil && <p className="text-base text-ink-2">{t('meds.snoozedUntil', { time: fmtTime(dose.log.snoozeUntil, lang) })}</p>}
          {status === 'taken' && dose.log && <p className="text-base text-ink-2">{fmtTime(dose.log.at, lang)}</p>}
          {status === 'skipped' && dose.log?.reason && <p className="text-base text-ink-2">{t(`meds.reasons.${dose.log.reason}`)}</p>}
          {status === 'not_confirmed' && <p className="text-base text-ink-2">{t('meds.notConfirmedHint')}</p>}
        </div>
      </div>
      {actionable && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button icon={Check} onClick={() => { log(med.id, day, time, 'taken'); toast(t('meds.takenToast')); }}>{t('meds.markTaken')}</Button>
          <Button variant="secondary" icon={AlarmClock} onClick={() => { log(med.id, day, time, 'snoozed', { snoozeMinutes: 15 }); toast(t('meds.snoozedToast'), 'info'); }}>{t('meds.snooze')}</Button>
          <Button variant="ghost" icon={X} onClick={() => setSkipOpen(true)}>{t('meds.skip')}</Button>
        </div>
      )}
      <Dialog open={skipOpen} onClose={() => setSkipOpen(false)} title={t('meds.skipTitle')}
        footer={<><Button variant="secondary" onClick={() => setSkipOpen(false)}>{t('common.cancel')}</Button>
          <Button onClick={() => { log(med.id, day, time, 'skipped', { reason }); toast(t('meds.skippedToast'), 'info'); setSkipOpen(false); }}>{t('meds.recordSkip')}</Button></>}>
        <p className="mb-4 text-lg"><strong>{med.name}</strong> · {fmtHHMM(time, lang)}</p>
        <SelectInput label={t('meds.skipReason')} value={reason} onChange={(e) => setReason(e.target.value)}>
          {SKIP_REASONS.map((r) => <option key={r} value={r}>{t(`meds.reasons.${r}`)}</option>)}
        </SelectInput>
      </Dialog>
    </li>
  );
}

export function MedicationCard({ med, onEdit, readOnly }: { med: Medication; onEdit?: () => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const remove = useApp((s) => s.removeMedication);
  return (
    <Card as="li" className="!p-5">
      <div className="flex items-start gap-4">
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary" aria-hidden><Pill className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{med.name} {med.strength && <span className="font-normal text-ink-2">· {med.strength}</span>}</p>
          {med.dosage && <p className="text-lg text-ink-2">{med.dosage}</p>}
          <p className="mt-2 flex flex-wrap gap-2">
            {med.frequency === 'as_needed' ? <Badge tone="info">{t('meds.asNeeded')}</Badge> : med.times.map((x) => <Badge key={x} tone="primary" icon={Clock}>{fmtHHMM(x, lang)}</Badge>)}
          </p>
          <p className="mt-2 text-base text-ink-2">
            {med.startDate && t('meds.from', { date: fmtDate(med.startDate, lang) })} {med.endDate ? t('meds.until', { date: fmtDate(med.endDate, lang) }) : `· ${t('meds.ongoing')}`}
            {med.doctor && ` · ${med.doctor}`}
          </p>
          {med.notes && <p className="mt-1 text-base text-ink-2">{med.notes}</p>}
        </div>
        {!readOnly && (
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            <IconButton label={`${t('common.edit')} ${med.name}`} icon={Pencil} onClick={onEdit} />
            <IconButton label={`${t('common.remove')} ${med.name}`} icon={Trash2} className="text-error hover:bg-error-light"
              onClick={async () => (await confirmAction({ title: t('meds.removeConfirm', { name: med.name }), danger: true, confirmLabel: t('common.remove') })) && remove(med.id)} />
          </div>
        )}
      </div>
    </Card>
  );
}

export function MedicineManager({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();
  const meds = useApp((s) => s.medications);
  const dlg = useDisclosure<Medication | 'new'>();
  return (
    <div>
      {meds.length === 0 ? (
        <EmptyState icon={Pill} title={t('meds.empty')} body={t('meds.emptyBody')} action={<Button icon={Plus} onClick={() => dlg.open('new')}>{t('meds.add')}</Button>} />
      ) : (
        <>
          <ul className={cx('grid gap-4', !compact && 'lg:grid-cols-2')}>
            {meds.map((m) => <MedicationCard key={m.id} med={m} onEdit={() => dlg.open(m)} />)}
          </ul>
          <Button variant="secondary" icon={Plus} className="mt-4" onClick={() => dlg.open('new')}>{t('meds.addAnother')}</Button>
        </>
      )}
      <MedicineDialog open={dlg.isOpen} med={dlg.value === 'new' ? null : dlg.value} onClose={dlg.close} />
    </div>
  );
}

/* ---------------- Trusted circle ---------------- */
export function TrustedContactCard({ c, onEdit, readOnly }: { c: TrustedContact; onEdit?: () => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const remove = useApp((s) => s.removeContact);
  const setPriority = useApp((s) => s.setContactPriority);
  return (
    <Card as="li" className={cx('!p-5', c.priority === 'primary' && 'border-primary border-2')}>
      <div className="flex items-start gap-4">
        <Avatar name={c.name} tone={c.priority === 'primary' ? 'primary' : c.priority === 'backup' ? 'info' : 'warm'} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{c.name}</p>
          <p className="text-lg text-ink-2">{t(`circle.rel.${c.relationship}`)}{c.location && ` · ${c.location}`}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {c.priority === 'primary' && <Badge tone="primary" icon={Star}>{t('circle.priorities.primary')}</Badge>}
            {c.priority === 'backup' && <Badge tone="info">{t('circle.priorities.backup')}</Badge>}
            {c.isEmergency && <Badge tone="error">{t('circle.emergency')}</Badge>}
            <Badge>{t(`circle.channels.${c.channel}`)}</Badge>
          </div>
        </div>
        {!readOnly && (
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            <IconButton label={`${t('common.edit')} ${c.name}`} icon={Pencil} onClick={onEdit} />
            <IconButton label={`${t('common.remove')} ${c.name}`} icon={Trash2} className="text-error hover:bg-error-light"
              onClick={async () => (await confirmAction({ title: t('circle.removeConfirm', { name: c.name }), danger: true, confirmLabel: t('common.remove') })) && remove(c.id)} />
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={telHref(c.phone)} className={btn('primary', 'md')}><Phone className="size-6" aria-hidden />{t('common.callName', { name: c.name.split(' ')[0] })}</a>
        {c.altPhone && <a href={telHref(c.altPhone)} className={btn('secondary', 'md')}><Phone className="size-6" aria-hidden />{c.altPhone}</a>}
        {!readOnly && c.priority !== 'primary' && <Button variant="ghost" onClick={() => setPriority(c.id, 'primary')}>{t('circle.makePrimary')}</Button>}
        {!readOnly && c.priority === 'other' && <Button variant="ghost" onClick={() => setPriority(c.id, 'backup')}>{t('circle.makeBackup')}</Button>}
      </div>
    </Card>
  );
}

const ORDER = { primary: 0, backup: 1, other: 2 };
export function ContactManager({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();
  const contacts = useApp((s) => s.contacts);
  const dlg = useDisclosure<TrustedContact | 'new'>();
  const sorted = [...contacts].sort((a, b) => ORDER[a.priority] - ORDER[b.priority]);
  return (
    <div>
      {contacts.length === 0 ? (
        <EmptyState icon={Users} title={t('circle.empty')} body={t('circle.emptyBody')} action={<Button icon={Plus} onClick={() => dlg.open('new')}>{t('circle.add')}</Button>} />
      ) : (
        <>
          <ul className={cx('grid gap-4', !compact && 'lg:grid-cols-2')}>
            {sorted.map((c) => <TrustedContactCard key={c.id} c={c} onEdit={() => dlg.open(c)} />)}
          </ul>
          <Button variant="secondary" icon={Plus} className="mt-4" onClick={() => dlg.open('new')}>{t('circle.addAnother')}</Button>
        </>
      )}
      <ContactDialog open={dlg.isOpen} contact={dlg.value === 'new' ? null : dlg.value} onClose={dlg.close} />
    </div>
  );
}

/* ---------------- Doctors ---------------- */
export function DoctorCard({ d, onEdit, readOnly }: { d: Doctor; onEdit?: () => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const remove = useApp((s) => s.removeDoctor);
  return (
    <Card as="li" className="!p-5">
      <div className="flex items-start gap-4">
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-info-light text-info" aria-hidden><Stethoscope className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{d.name}</p>
          {d.specialty && <p className="text-lg text-ink-2">{d.specialty}</p>}
          {(d.clinic || d.phc) && <p className="mt-1 flex items-center gap-2 text-lg"><Hospital className="size-5 shrink-0 text-ink-2" aria-hidden />{[d.clinic, d.phc].filter(Boolean).join(' · ')}</p>}
          {d.address && <p className="flex items-center gap-2 text-base text-ink-2"><MapPin className="size-5 shrink-0" aria-hidden />{d.address}</p>}
          {d.nextAppointment && <p className="mt-2"><Badge tone="primary" icon={CalendarClock}>{t('doctors.nextAppointment')}: {fmtDateTime(d.nextAppointment, lang)}</Badge></p>}
          {d.notes && <p className="mt-2 text-base text-ink-2">{d.notes}</p>}
        </div>
        {!readOnly && (
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            <IconButton label={`${t('common.edit')} ${d.name}`} icon={Pencil} onClick={onEdit} />
            <IconButton label={`${t('common.remove')} ${d.name}`} icon={Trash2} className="text-error hover:bg-error-light"
              onClick={async () => (await confirmAction({ title: t('doctors.removeConfirm', { name: d.name }), danger: true, confirmLabel: t('common.remove') })) && remove(d.id)} />
          </div>
        )}
      </div>
      {d.phone && <a href={telHref(d.phone)} className={cx(btn('secondary', 'md'), 'mt-4')}><Phone className="size-6" aria-hidden />{t('common.call')} {d.phone}</a>}
    </Card>
  );
}

export function DoctorManager({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();
  const doctors = useApp((s) => s.doctors);
  const dlg = useDisclosure<Doctor | 'new'>();
  return (
    <div>
      {doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title={t('doctors.empty')} body={t('doctors.emptyBody')} action={<Button icon={Plus} onClick={() => dlg.open('new')}>{t('doctors.add')}</Button>} />
      ) : (
        <>
          <ul className={cx('grid gap-4', !compact && 'lg:grid-cols-2')}>
            {doctors.map((d) => <DoctorCard key={d.id} d={d} onEdit={() => dlg.open(d)} />)}
          </ul>
          <Button variant="secondary" icon={Plus} className="mt-4" onClick={() => dlg.open('new')}>{t('doctors.addAnother')}</Button>
        </>
      )}
      <DoctorDialog open={dlg.isOpen} doctor={dlg.value === 'new' ? null : dlg.value} onClose={dlg.close} />
    </div>
  );
}

/* ---------------- Appointments ---------------- */
export function AppointmentCard({ a, readOnly }: { a: Appointment; readOnly?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const setStatus = useApp((s) => s.setAppointmentStatus);
  const [mode, setMode] = useState<'edit' | 'reschedule' | null>(null);
  const d = new Date(a.datetime);
  const tone = a.status === 'completed' ? 'success' : a.status === 'cancelled' ? 'neutral' : 'primary';
  return (
    <Card as="li" className={cx('!p-5', a.status === 'cancelled' && 'opacity-80')}>
      <div className="flex items-start gap-4">
        <div className="flex w-20 shrink-0 flex-col items-center rounded-2xl bg-primary-light px-2 py-3 text-primary-dark" aria-hidden>
          <span className="text-base font-bold uppercase">{fmtDate(d, lang, { month: 'short' })}</span>
          <span className="text-4xl font-bold leading-none">{fmtDate(d, lang, { day: 'numeric' })}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{a.doctorName}</p>
          <p className="text-lg text-ink-2">{fmtWeekday(d, lang)} · {fmtTime(d, lang)}</p>
          {a.clinic && <p className="flex items-center gap-2 text-lg"><Hospital className="size-5 shrink-0 text-ink-2" aria-hidden />{a.clinic}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={tone}>{t(`appt.status.${a.status}`)}</Badge>
            {a.reminder !== 'none' && a.status === 'scheduled' && <Badge icon={AlarmClock}>{t(`appt.reminders.${a.reminder}`)}</Badge>}
            <PendingBadge sync={a.sync} />
          </div>
          {a.instructions && <p className="mt-3 text-base"><strong>{t('appt.instructions')}:</strong> {a.instructions}</p>}
          {a.documents && <p className="mt-1 flex items-start gap-2 text-base"><FileText className="mt-0.5 size-5 shrink-0" aria-hidden /><span><strong>{t('appt.carry')}:</strong> {a.documents}</span></p>}
          {a.notes && <p className="mt-1 text-base text-ink-2">{a.notes}</p>}
        </div>
      </div>
      {!readOnly && a.status === 'scheduled' && (
        <div className="mt-4 flex flex-wrap gap-3">
          {a.phone && <a href={telHref(a.phone)} className={btn('secondary', 'sm')}><Phone className="size-5" aria-hidden />{t('appt.callClinic')}</a>}
          <Button size="sm" variant="secondary" icon={Repeat} onClick={() => setMode('reschedule')}>{t('appt.reschedule')}</Button>
          <Button size="sm" variant="soft" icon={CircleCheck} onClick={() => setStatus(a.id, 'completed')}>{t('appt.complete')}</Button>
          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setMode('edit')}>{t('common.edit')}</Button>
          <Button size="sm" variant="ghost" className="text-error" icon={X}
            onClick={async () => (await confirmAction({ title: t('appt.cancelConfirm', { doctor: a.doctorName }), danger: true, confirmLabel: t('appt.cancel') })) && setStatus(a.id, 'cancelled')}>
            {t('appt.cancel')}
          </Button>
        </div>
      )}
      <AppointmentDialog open={!!mode} appt={a} reschedule={mode === 'reschedule'} onClose={() => setMode(null)} />
    </Card>
  );
}

export const upcomingAppointments = (list: Appointment[], now = new Date()) =>
  list.filter((a) => a.status === 'scheduled' && new Date(a.datetime).getTime() > now.getTime() - 3600_000).sort((a, b) => a.datetime.localeCompare(b.datetime));

/* ---------------- Activity ---------------- */
export function ActivityList({ items, limit = 6 }: { items: ActivityItem[]; limit?: number }) {
  const { t } = useTranslation();
  const lang = useLang();
  const icons: Partial<Record<ActivityItem['kind'], typeof Check>> = { checkin: CircleCheck, timer_return: CircleCheck, dose_taken: Pill, dose_skipped: Pill, appointment_added: CalendarCheck, appointment_completed: CalendarCheck };
  if (!items.length) return <p className="text-lg text-ink-2">{t('home.activityEmpty')}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.slice(0, limit).map((a) => {
        const Icon = icons[a.kind] ?? Clock;
        const params = { ...a.params, type: a.params.type ? t(`health.types.${a.params.type}`) : '' };
        return (
          <li key={a.id} className="flex items-center gap-3 py-3">
            <Icon className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1 text-lg">{t(`activity.${a.kind}`, params)}</span>
            <span className="shrink-0 text-base text-ink-2">{fmtRelative(a.at, lang)}</span>
            <PendingBadge sync={a.sync} />
          </li>
        );
      })}
    </ul>
  );
}
