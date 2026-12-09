import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Ambulance, BadgeCheck, BellRing, Check, CircleCheck, Footprints, Handshake, MapPin, MessageSquareText, Phone, ShieldAlert, Siren,
  Timer, TriangleAlert, UserCheck, UserRound, type LucideIcon,
} from 'lucide-react';
import { Badge, Button, btn, Card, cx, Notice, Segmented, SelectInput, TextArea } from '../ui';
import { Dialog } from '../ui/Dialog';
import { PendingBadge } from './cards';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import { ACTIVE } from '../../store/selectors';
import { useLang, useOnline, useSeniorName } from '../../lib/hooks';
import { fmtDateTime, fmtRelative, fmtTime } from '../../lib/time';
import type { Incident, IncidentEvent, ResolutionReason, VisitPriority } from '../../types';

const TYPE_ICON: Record<Incident['type'], LucideIcon> = { sos: Siren, missed_checkin: UserCheck, timer_overdue: Timer };
const STATUS_TONE = {
  open: 'error', acknowledged: 'warning', contact_made: 'success', volunteer_assigned: 'info', volunteer_on_site: 'info', resolved: 'success', cancelled: 'neutral',
} as const;

function useEventText() {
  const { t } = useTranslation();
  const senior = useSeniorName();
  return (inc: Incident, e: IncidentEvent) => {
    const actor =
      e.actorName ||
      (e.actorRole === 'senior' ? senior : e.actorRole === 'family' ? t('roles.family') : e.actorRole === 'volunteer' ? t('roles.volunteer') : t('common.system'));
    let meta = e.meta ?? '';
    if (e.kind === 'visit_completed' && meta) meta = t(`volunteer.outcomes.${meta}`);
    if (e.kind === 'resolved' && meta) meta = t(`incident.reasons.${meta}`);
    if (e.kind === 'created' && inc.type === 'sos') return t('incident.ev.created_sos', { actor });
    if (e.kind === 'created' && inc.type === 'timer_overdue') return t('incident.ev.created_timer', { actor: senior });
    return t(`incident.ev.${e.kind}`, { actor, meta });
  };
}

export function IncidentTimeline({ incident }: { incident: Incident }) {
  const lang = useLang();
  const text = useEventText();
  const icons: Partial<Record<IncidentEvent['kind'], LucideIcon>> = {
    created: BellRing, circle_alerted: BellRing, acknowledged: Check, contact_made: Handshake, called_senior: Phone, volunteer_assigned: UserRound,
    volunteer_accepted: BadgeCheck, volunteer_arrived: Footprints, visit_completed: CircleCheck, escalated: ShieldAlert, note: MessageSquareText,
    resolved: CircleCheck, cancelled_by_senior: CircleCheck, senior_returned: CircleCheck,
  };
  return (
    <ol className="relative ml-3 border-l-2 border-line pl-6">
      {incident.events.map((e) => {
        const Icon = icons[e.kind] ?? Check;
        return (
          <li key={e.id} className="relative pb-5 last:pb-0">
            <span className="absolute -left-[2.35rem] top-0 inline-flex size-9 items-center justify-center rounded-full border-2 border-line bg-surface text-primary" aria-hidden>
              <Icon className="size-5" />
            </span>
            <p className="text-lg font-bold leading-snug">{text(incident, e)}</p>
            {e.note && <p className="mt-1 rounded-lg bg-bg px-3 py-2 text-base">{e.note}</p>}
            <p className="text-base text-ink-2"><time dateTime={e.at}>{fmtDateTime(e.at, lang)}</time></p>
          </li>
        );
      })}
    </ol>
  );
}

function AssignDialog({ incident, onClose }: { incident: Incident; onClose: () => void }) {
  const { t } = useTranslation();
  const senior = useSeniorName();
  const volunteers = useApp((s) => s.volunteers);
  const assign = useApp((s) => s.assignVolunteer);
  const toast = useUi((s) => s.toast);
  const [vid, setVid] = useState(volunteers.find((v) => v.available)?.id ?? '');
  const [priority, setPriority] = useState<VisitPriority>(incident.type === 'sos' ? 'urgent' : 'high');
  const [reason, setReason] = useState(t('incident.reasonDefault', { name: senior }));
  return (
    <Dialog open onClose={onClose} title={t('incident.assignTitle')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
        <Button disabled={!vid} onClick={() => { assign(incident.id, vid, priority, reason); toast(t('incident.assigned')); onClose(); }}>{t('incident.send')}</Button></>}>
      <p className="mb-4 text-lg text-ink-2">{t('incident.assignDesc')}</p>
      <fieldset className="mb-5">
        <legend className="mb-2 text-lg font-bold">{t('incident.chooseVolunteer')}</legend>
        <div className="space-y-2">
          {volunteers.map((v) => (
            <label key={v.id} className={cx('flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-base has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus', vid === v.id ? 'border-primary bg-primary-light/60' : 'border-line', !v.available && 'opacity-60')}>
              <input type="radio" name="vol" className="size-6 accent-[var(--color-primary)]" checked={vid === v.id} disabled={!v.available} onChange={() => setVid(v.id)} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{v.name}{v.isMe && ` (${t('common.you')})`}</span>
                <span className="block text-base text-ink-2">{v.village} · {v.ward} · {v.skills.map((s) => t(`volunteer.skill.${s}`)).join(', ')}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <Badge tone={v.verified ? 'success' : 'warning'}>{v.verified ? t('incident.verified') : t('incident.unverified')}</Badge>
                <Badge tone={v.available ? 'primary' : 'neutral'}>{v.available ? t('incident.available') : t('incident.unavailable')}</Badge>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Segmented label={t('incident.priority')} value={priority} onChange={setPriority} options={(['urgent', 'high', 'routine'] as const).map((p) => ({ value: p, label: t(`incident.priorities.${p}`) }))} />
      <div className="mt-5"><TextArea label={t('incident.reason')} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
    </Dialog>
  );
}

export function IncidentCard({ incident, readOnly }: { incident: Incident; readOnly?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const online = useOnline();
  const senior = useSeniorName();
  const village = useApp((s) => [s.senior.village, s.senior.address].filter(Boolean).join(' · '));
  const seniorPhone = useApp((s) => (s.roles.includes('senior') ? s.session?.phone : undefined));
  const visit = useApp((s) => s.visits.find((v) => v.id === incident.visitId));
  const volunteer = useApp((s) => s.volunteers.find((v) => v.id === visit?.volunteerId));
  const a = useApp();
  const toast = useUi((s) => s.toast);
  const [dialog, setDialog] = useState<'assign' | 'escalate' | 'note' | 'resolve' | null>(null);
  const [showTimeline, setShowTimeline] = useState(ACTIVE(incident));
  const [note, setNote] = useState('');
  const [reason, setReason] = useState<ResolutionReason>('senior_safe');
  const Icon = TYPE_ICON[incident.type];
  const active = ACTIVE(incident);
  const canAct = active && !readOnly;
  const needsVolunteer = !visit || visit.status === 'declined' || visit.status === 'completed';

  return (
    <Card as="article" className={cx(active && incident.type === 'sos' && incident.status === 'open' && 'border-2 border-error')} aria-labelledby={`inc-${incident.id}`}>
      <div className="flex flex-wrap items-start gap-4">
        <span className={cx('inline-flex size-14 shrink-0 items-center justify-center rounded-2xl', incident.type === 'sos' ? 'bg-error-light text-error' : 'bg-warning-light text-warning')} aria-hidden>
          <Icon className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`inc-${incident.id}`} className="text-2xl font-bold">{t(`incident.types.${incident.type}`)}</h3>
          <p className="text-lg text-ink-2">{t('incident.created', { time: `${fmtTime(incident.createdAt, lang)} · ${fmtRelative(incident.createdAt, lang)}` })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={STATUS_TONE[incident.status]}>{t(`incident.status.${incident.status}`)}</Badge>
            {incident.escalated && <Badge tone="error" icon={ShieldAlert}>{t('incident.escalated')}</Badge>}
            <PendingBadge sync={incident.sync} />
          </div>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 rounded-xl bg-bg p-4 sm:grid-cols-3">
        <div><dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('incident.responsible')}</dt><dd className="text-lg">{incident.responsible || t('incident.nobody')}</dd></div>
        <div><dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('incident.location')}</dt><dd className="flex items-start gap-1 text-lg"><MapPin className="mt-1 size-5 shrink-0" aria-hidden />{village || t('incident.locationUnknown')}</dd></div>
        {volunteer && (
          <div>
            <dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('roles.volunteer')}</dt>
            <dd className="text-lg">{volunteer.name} · <span className="text-ink-2">{visit && t(visit.status === 'completed' ? 'volunteer.completed' : 'volunteer.active')}</span></dd>
            {visit?.status === 'assigned' && <dd className="text-base text-ink-2">{t('incident.waitingVolunteer', { name: volunteer.name.split(' ')[0] })}</dd>}
          </div>
        )}
      </dl>

      {incident.resolution && (
        <p className="mt-4 text-lg"><strong>{t(`incident.reasons.${incident.resolution.reason}`)}</strong>{incident.resolution.note && ` — ${incident.resolution.note}`}</p>
      )}

      {canAct && !online && <Notice tone="warning" icon={TriangleAlert} className="mt-4">{t('family.offlineActions')}</Notice>}
      {canAct && online && (
        <div className="mt-5 flex flex-wrap gap-3">
          {incident.status === 'open' && <Button icon={Check} onClick={() => { a.acknowledge(incident.id); toast(t('incident.acknowledgedToast')); }}>{t('incident.acknowledge')}</Button>}
          {seniorPhone ? (
            <a href={telHref(seniorPhone)} onClick={() => a.logCallSenior(incident.id)} className={btn('secondary', 'md')}><Phone className="size-6" aria-hidden />{t('incident.callSenior', { name: senior })}</a>
          ) : (
            <Button variant="secondary" icon={Phone} disabled title={t('incident.noPhone')}>{t('incident.noPhone')}</Button>
          )}
          {incident.status !== 'contact_made' && <Button variant="secondary" icon={Handshake} onClick={() => a.markContact(incident.id)}>{t('incident.contactMade')}</Button>}
          {needsVolunteer && <Button variant="secondary" icon={UserRound} onClick={() => setDialog('assign')}>{t('incident.assign')}</Button>}
          <Button variant="outline-danger" icon={ShieldAlert} onClick={() => setDialog('escalate')}>{t('incident.escalate')}</Button>
          <Button variant="ghost" icon={MessageSquareText} onClick={() => setDialog('note')}>{t('incident.note')}</Button>
          <Button variant="soft" icon={CircleCheck} onClick={() => setDialog('resolve')}>{t('incident.resolve')}</Button>
        </div>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <Button variant="ghost" size="sm" aria-expanded={showTimeline} onClick={() => setShowTimeline((x) => !x)} className="-ml-3">
          {showTimeline ? t('incident.hideTimeline') : t('incident.showTimeline')} ({incident.events.length})
        </Button>
        {showTimeline && <div className="mt-4"><IncidentTimeline incident={incident} /></div>}
      </div>

      {dialog === 'assign' && <AssignDialog incident={incident} onClose={() => setDialog(null)} />}
      <Dialog open={dialog === 'escalate'} onClose={() => setDialog(null)} title={t('incident.escalateTitle')} tone="error">
        <p className="mb-5 text-lg text-ink-2">{t('incident.escalateBody')}</p>
        <div className="space-y-3">
          <a href={telHref(EMERGENCY_NUMBERS.emergency)} onClick={() => { a.escalate(incident.id, '112'); setDialog(null); }} className={btn('danger', 'lg', true)}><Phone className="size-7" aria-hidden />{t('sos.call112')}</a>
          <a href={telHref(EMERGENCY_NUMBERS.ambulance)} onClick={() => { a.escalate(incident.id, '108'); setDialog(null); }} className={btn('outline-danger', 'lg', true)}><Ambulance className="size-7" aria-hidden />{t('sos.call108')}</a>
        </div>
      </Dialog>
      <Dialog open={dialog === 'note'} onClose={() => setDialog(null)} title={t('incident.noteTitle')}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>{t('common.cancel')}</Button>
          <Button disabled={!note.trim()} onClick={() => { a.addNote(incident.id, note.trim()); setNote(''); toast(t('incident.noteSaved')); setDialog(null); }}>{t('common.save')}</Button></>}>
        <TextArea label={t('incident.note')} placeholder={t('incident.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
      </Dialog>
      <Dialog open={dialog === 'resolve'} onClose={() => setDialog(null)} title={t('incident.resolveTitle')}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>{t('common.cancel')}</Button>
          <Button onClick={() => { a.resolve(incident.id, reason, note.trim()); setNote(''); toast(t('incident.resolved')); setDialog(null); }}>{t('incident.resolve')}</Button></>}>
        <div className="space-y-5">
          <SelectInput label={t('incident.resolveReason')} value={reason} onChange={(e) => setReason(e.target.value as ResolutionReason)}>
            {(['senior_safe', 'visited', 'false_alarm', 'hospital', 'other'] as const).map((r) => <option key={r} value={r}>{t(`incident.reasons.${r}`)}</option>)}
          </SelectInput>
          <TextArea label={t('incident.resolveNote')} optional value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </Dialog>
    </Card>
  );
}
