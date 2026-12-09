import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, ArrowRight, BellRing, CalendarClock, CircleCheck, Clock, Compass, HeartPulse, Info, Pill, ShieldAlert, Smartphone, Timer, TriangleAlert, UserCheck } from 'lucide-react';
import { Avatar, Badge, Button, btn, Card, CardTitle, cx, EmptyState, KeyValue, Notice, PageHeader } from '../../components/ui';
import { confirmAction } from '../../components/ui/Dialog';
import { IncidentCard } from '../../components/care/incidents';
import { ActivityList, formatReading, upcomingAppointments } from '../../components/care/cards';
import { useApp, type AppData } from '../../store/app';
import { useUi } from '../../store/prefs';
import { ACTIVE, dosesFor, hasConsent, seniorStatus, sharedOnly, type SeniorStatusKey } from '../../store/selectors';
import { useLang, useNow, useOnline, useSeniorName } from '../../lib/hooks';
import { fmtDateTime, fmtHHMM, fmtRelative, fmtTime } from '../../lib/time';

export const STATUS_TONE: Record<SeniorStatusKey, 'error' | 'warning' | 'success' | 'neutral' | 'info'> = {
  assistance_requested: 'error', incident_in_progress: 'error', contact_established: 'success', waiting_response: 'warning',
  checked_in: 'success', overdue: 'warning', not_due: 'neutral', no_recent_sync: 'warning', never: 'neutral',
};

/** Activity the family may see, respecting the senior's sharing choices */
export const familyActivity = (s: AppData) =>
  sharedOnly(s.activity).filter((a) => {
    if (a.kind.startsWith('dose_') || a.kind === 'medicine_added') return hasConsent(s, 'familyMeds');
    if (a.kind === 'reading_added') return hasConsent(s, 'familyReadings');
    if (a.kind.startsWith('appointment_')) return hasConsent(s, 'familyHealth');
    return true;
  });

export function SeniorStatusCard() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const online = useOnline();
  const s = useApp();
  const name = useSeniorName();
  const status = seniorStatus(s, now);
  const last = sharedOnly(s.checkins)[0];
  const tone = STATUS_TONE[status.key];
  const due = fmtHHMM(s.safety.checkinTime, lang);
  const Icon = tone === 'success' ? CircleCheck : tone === 'error' ? BellRing : tone === 'warning' ? TriangleAlert : Clock;
  const ring = { error: 'border-error', warning: 'border-warning', success: 'border-success', neutral: 'border-line', info: 'border-info' }[tone];
  return (
    <Card className={cx('border-2', ring)} aria-labelledby="senior-status">
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={s.senior.fullName || name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 id="senior-status" className="text-3xl font-bold">{s.senior.fullName || name}</h2>
          <p className="text-lg text-ink-2">{[s.senior.age && t('common.years', { count: s.senior.age }), s.senior.village].filter(Boolean).join(' · ') || t('family.noSenior', { name })}</p>
        </div>
        <Badge tone={tone} icon={Icon} className="!px-4 !py-2 !text-lg">{t(`family.status.${status.key}`)}</Badge>
      </div>
      <p className="mt-5 text-lg">{t(`family.statusDesc.${status.key}`, { name, time: status.at ? fmtRelative(status.at, lang, now) : due })}</p>
      {s.timer && <Notice tone="info" icon={Timer} className="mt-4">{t('family.timerRunning', { time: fmtTime(s.timer.dueAt, lang) })}</Notice>}
      <dl className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
        <KeyValue label={t('family.lastCheckin')}>{last ? fmtDateTime(last.at, lang) : t('family.unknown')}</KeyValue>
        <KeyValue label={t('family.lastSync')}>{s.lastSyncAt ? fmtRelative(s.lastSyncAt, lang, now) : t('shell.neverSynced')}</KeyValue>
        <KeyValue label={t('family.device')}>
          <span className={cx('inline-flex items-center gap-2 font-bold', online ? 'text-success' : 'text-warning')}>
            <Smartphone className="size-5" aria-hidden />{online ? t('family.deviceOnline') : t('family.deviceOffline')}
          </span>
        </KeyValue>
      </dl>
    </Card>
  );
}

export default function FamilyOverview() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const online = useOnline();
  const s = useApp();
  const name = useSeniorName();
  const toast = useUi((x) => x.toast);
  const status = seniorStatus(s, now);
  const active = sharedOnly(s.incidents).filter(ACTIVE);
  const urgent = ['assistance_requested', 'incident_in_progress', 'waiting_response'].includes(status.key);
  const nextKey = urgent ? 'urgent' : status.key === 'overdue' || status.key === 'no_recent_sync' ? 'overdue' : 'fine';
  const doses = dosesFor(s.medications, s.medLogs, undefined, now).filter((d) => d.log?.sync !== 'pending');
  const appt = upcomingAppointments(sharedOnly(s.appointments), now)[0];
  const reading = sharedOnly(s.readings).sort((a, b) => b.at.localeCompare(a.at))[0];

  const startCheck = async () => {
    if (await confirmAction({ title: t('family.startCheck'), body: t('family.startCheckBody') })) {
      s.startWelfareCheck();
      toast(t('family.startCheckDone'));
    }
  };

  return (
    <div>
      <PageHeader title={t('family.overview')} subtitle={s.family?.name ? [s.family.name, s.family.relationship && t(`circle.rel.${s.family.relationship}`)].filter(Boolean).join(' · ') : undefined} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <SeniorStatusCard />
        <Card aria-labelledby="next-h" className={cx(urgent && 'bg-error-light/40')}>
          <CardTitle id="next-h" icon={Compass} tone={urgent ? 'error' : 'primary'}>{t('family.nextTitle')}</CardTitle>
          <p className="text-xl">{t(`family.next.${nextKey}`)}</p>
          {!active.length && (
            <Button variant={nextKey === 'overdue' ? 'primary' : 'secondary'} icon={UserCheck} className="mt-5" full onClick={startCheck} disabled={!online}>{t('family.startCheck')}</Button>
          )}
          {!online && <p className="mt-3 text-base text-warning">{t('family.offlineActions')}</p>}
        </Card>
      </div>

      <section className="mt-8" aria-labelledby="alerts-h">
        <h2 id="alerts-h" className="mb-4 flex items-center gap-3 text-3xl font-bold"><ShieldAlert className="size-8 text-error" aria-hidden />{t('family.activeIncidents')}</h2>
        {active.length ? (
          <div className="space-y-5">{active.map((i) => <IncidentCard key={i.id} incident={i} />)}</div>
        ) : (
          <EmptyState icon={CircleCheck} title={t('family.noIncidents')} body={t('family.noIncidentsBody')} />
        )}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="glance-h">
          <CardTitle id="glance-h" icon={HeartPulse} action={<Link to="/family/health" className="inline-flex min-h-12 items-center gap-1 rounded-xl px-3 text-lg font-bold text-primary hover:bg-primary-light">{t('home.viewAll')}<ArrowRight className="size-5" aria-hidden /></Link>}>{t('family.healthGlance')}</CardTitle>
          <ul className="space-y-4">
            <li className="flex items-start gap-3">
              <Pill className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-lg font-bold">{t('meds.today')}</p>
                {hasConsent(s, 'familyMeds') ? (
                  <p className="text-lg text-ink-2">{doses.length ? `${doses.filter((d) => d.status === 'taken').length} / ${doses.length} · ${t('meds.status.taken')}` : t('meds.noneToday')}</p>
                ) : <p className="text-lg text-ink-2">{t('family.notShared', { name })}</p>}
              </div>
            </li>
            <li className="flex items-start gap-3">
              <CalendarClock className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-lg font-bold">{t('home.apptTitle')}</p>
                {hasConsent(s, 'familyHealth') ? (
                  <p className="text-lg text-ink-2">{appt ? `${appt.doctorName} · ${fmtDateTime(appt.datetime, lang)}` : t('appt.none')}</p>
                ) : <p className="text-lg text-ink-2">{t('family.notShared', { name })}</p>}
              </div>
            </li>
            <li className="flex items-start gap-3">
              <HeartPulse className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-lg font-bold">{t('home.lastReading')}</p>
                {hasConsent(s, 'familyReadings') ? (
                  <p className="text-lg text-ink-2">{reading ? `${t(`health.types.${reading.type}`)}: ${formatReading(reading, lang)} · ${fmtRelative(reading.at, lang, now)}` : t('health.empty')}</p>
                ) : <p className="text-lg text-ink-2">{t('family.notShared', { name })}</p>}
              </div>
            </li>
          </ul>
          <p className="mt-5 flex items-center gap-2 text-base text-ink-2"><Info className="size-5 shrink-0" aria-hidden />{t('family.selfReported', { name })}</p>
        </Card>
        <Card aria-labelledby="fact-h">
          <CardTitle id="fact-h" icon={Activity}>{t('family.activity')}</CardTitle>
          <ActivityList items={familyActivity(s)} limit={8} />
        </Card>
      </div>
      <Link to="/family/safety" className={cx(btn('ghost', 'md'), 'mt-6')}>{t('family.safety')} <ArrowRight className="size-5" aria-hidden /></Link>
    </div>
  );
}
