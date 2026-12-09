import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Ambulance, ChevronLeft, CircleCheck, ClipboardCheck, Footprints, MapPin, Phone, Save, TriangleAlert } from 'lucide-react';
import { Badge, Button, btn, Card, CardTitle, cx, EmptyState, Notice, Segmented, SelectInput, TextArea, Toggle } from '../../components/ui';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import { useLang, useOnline } from '../../lib/hooks';
import { fmtTime } from '../../lib/time';
import { PRIORITY_TONE, useMyVisits, useVisitInfo } from './shared';
import type { ChecklistKey, VisitOutcome } from '../../types';

const CHECKS: ChecklistKey[] = ['reached', 'attempted', 'contact', 'wellbeing', 'family', 'more_help', 'referral'];
const OUTCOMES: VisitOutcome[] = ['safe_well', 'safe_needs_support', 'not_found', 'referred_health', 'emergency_called'];

export default function VisitDetail() {
  const { t } = useTranslation();
  const lang = useLang();
  const online = useOnline();
  const { id } = useParams();
  const v = useMyVisits().find((x) => x.id === id);
  const info = useVisitInfo();
  const a = useApp();
  const toast = useUi((s) => s.toast);
  if (!v) return <EmptyState icon={Footprints} title={t('volunteer.notFound')} action={<Link to="/volunteer/visits" className={btn('primary')}>{t('volunteer.backToVisits')}</Link>} />;
  const done = v.status === 'completed';
  const canComplete = !!v.arrivedAt && !!v.outcome && !done;

  return (
    <div>
      <Link to="/volunteer/visits" className={cx(btn('ghost', 'sm'), '-ml-3 mb-4')}><ChevronLeft className="size-5" aria-hidden />{t('volunteer.backToVisits')}</Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold">{t('volunteer.visitFor', { name: info.name })}</h1>
          <p className="mt-2 flex items-center gap-2 text-lg text-ink-2"><MapPin className="size-5" aria-hidden />{info.showLoc ? [info.village, info.landmark].filter(Boolean).join(' · ') : t('volunteer.notShared')}</p>
        </div>
        <Badge tone={PRIORITY_TONE[v.priority]}>{t(`incident.priorities.${v.priority}`)}</Badge>
      </header>

      <Notice tone="error" icon={TriangleAlert} title={t('volunteer.emergencyTitle')} className="mb-6">
        <p>{t('volunteer.emergencyBody')}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={telHref(EMERGENCY_NUMBERS.ambulance)} className={btn('danger', 'md')}><Ambulance className="size-6" aria-hidden />{t('sos.call108')}</a>
          <a href={telHref(EMERGENCY_NUMBERS.emergency)} className={btn('outline-danger', 'md')}><Phone className="size-6" aria-hidden />{t('sos.call112')}</a>
        </div>
      </Notice>

      <Card className="mb-6">
        <CardTitle icon={Footprints}>{t('incident.reason')}</CardTitle>
        <p className="text-xl">{v.reason}</p>
        {info.mobility && <p className="mt-2 text-lg"><strong>{t('volunteer.mobilityNeeds')}:</strong> {info.mobility}</p>}
        <ul className="mt-4 space-y-1 text-lg text-ink-2">
          {v.acceptedAt && <li>{t('volunteer.acceptedAt', { time: fmtTime(v.acceptedAt, lang) })}</li>}
          {v.arrivedAt && <li>{t('volunteer.arrivedAt', { time: fmtTime(v.arrivedAt, lang) })}</li>}
          {v.completedAt && <li className="font-bold text-success">{t('volunteer.completedAt', { time: fmtTime(v.completedAt, lang) })}</li>}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          {!v.arrivedAt && <Button size="lg" icon={MapPin} disabled={!online} onClick={() => a.markArrived(v.id)}>{t('volunteer.arrived')}</Button>}
          {info.familyPhone && <a href={telHref(info.familyPhone)} className={btn('secondary', 'lg')}><Phone className="size-6" aria-hidden />{t('volunteer.contactFamily')}</a>}
        </div>
      </Card>

      <Card className="mb-6" aria-labelledby="chk-h">
        <CardTitle id="chk-h" icon={ClipboardCheck}>{t('volunteer.checklist')}</CardTitle>
        <p className="-mt-2 mb-4 text-lg text-ink-2">{t('volunteer.checklistNote')}</p>
        <ul className="space-y-2">
          {CHECKS.map((k) => (
            <li key={k}>
              <label className={cx('flex min-h-14 cursor-pointer items-center gap-4 rounded-xl border-2 px-4 py-3 text-lg transition-base has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus', v.checklist[k] ? 'border-primary bg-primary-light/60 font-bold' : 'border-line')}>
                <input type="checkbox" className="size-7 shrink-0 accent-[var(--color-primary)]" checked={!!v.checklist[k]} disabled={done} onChange={(e) => a.setChecklist(v.id, k, e.target.checked)} />
                {t(`volunteer.check.${k}`)}
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-labelledby="out-h">
        <CardTitle id="out-h" icon={CircleCheck}>{t('volunteer.outcomeTitle')}</CardTitle>
        <div className="space-y-5">
          <SelectInput label={t('volunteer.outcome')} value={v.outcome ?? ''} disabled={done} onChange={(e) => a.updateVisit(v.id, { outcome: (e.target.value || undefined) as VisitOutcome })}>
            <option value="">{t('common.select')}</option>
            {OUTCOMES.map((o) => <option key={o} value={o}>{t(`volunteer.outcomes.${o}`)}</option>)}
          </SelectInput>
          <Segmented label={t('volunteer.moreHelp')} value={v.moreHelp} onChange={(m) => !done && a.updateVisit(v.id, { moreHelp: m })}
            options={(['none', 'family', 'health', 'emergency'] as const).map((m) => ({ value: m, label: t(`volunteer.moreHelps.${m}`) }))} />
          <TextArea label={t('volunteer.notes')} optional value={v.notes} disabled={done} onChange={(e) => a.updateVisit(v.id, { notes: e.target.value })} />
          <Toggle label={t('volunteer.followUp')} checked={v.followUp} disabled={done} onChange={(f) => a.updateVisit(v.id, { followUp: f })} />
        </div>
        {!done && (
          <>
            {!v.arrivedAt && <p className="mt-5 text-lg font-bold text-warning">{t('volunteer.needArrival')}</p>}
            {v.arrivedAt && !v.outcome && <p className="mt-5 text-lg font-bold text-warning">{t('volunteer.needOutcome')}</p>}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" icon={Save} onClick={() => toast(t('volunteer.progressSaved'), 'info')}>{t('volunteer.saveProgress')}</Button>
              <Button size="lg" icon={CircleCheck} disabled={!canComplete || !online} onClick={() => { a.completeVisit(v.id); toast(t('volunteer.completedToast')); }}>{t('volunteer.complete')}</Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
