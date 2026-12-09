import { useTranslation } from 'react-i18next';
import { CalendarCheck, History, ShieldCheck } from 'lucide-react';
import { Card, CardTitle, cx, EmptyState, PageHeader } from '../../components/ui';
import { IncidentCard } from '../../components/care/incidents';
import { SeniorStatusCard } from './Overview';
import { useApp } from '../../store/app';
import { ACTIVE, sharedOnly } from '../../store/selectors';
import { useLang, useNow } from '../../lib/hooks';
import { dayKey, daysAgo, fmtDate, fmtHHMM, fmtTime } from '../../lib/time';

export function CheckinStrip({ days = 14 }: { days?: number }) {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const checkins = sharedOnly(useApp((s) => s.checkins));
  const cells = Array.from({ length: days }, (_, i) => daysAgo(days - 1 - i, now)).map((d) => {
    const key = dayKey(d);
    const c = checkins.filter((x) => dayKey(x.at) === key).sort((a, b) => a.at.localeCompare(b.at))[0];
    return { d, key, c };
  });
  return (
    <ol className="grid grid-cols-7 gap-2">
      {cells.map(({ d, key, c }) => (
        <li key={key} className={cx('flex min-h-24 flex-col items-center justify-center rounded-xl border p-1 text-center', c ? 'border-success/40 bg-success-light' : 'border-line bg-bg')}>
          <span className="text-sm font-bold uppercase text-ink-2">{fmtDate(d, lang, { weekday: 'short' })}</span>
          <span className="text-xl font-bold">{fmtDate(d, lang, { day: 'numeric' })}</span>
          <span className={cx('text-sm', c ? 'font-bold text-success' : 'text-ink-2')}>{c ? fmtTime(c.at, lang) : '—'}</span>
          <span className="sr-only">{c ? t('family.checkedIn') : t('family.noCheckin')}</span>
        </li>
      ))}
    </ol>
  );
}

export default function FamilySafety() {
  const { t } = useTranslation();
  const safety = useApp((s) => s.safety);
  const lang = useLang();
  const incidents = sharedOnly(useApp((s) => s.incidents));
  const active = incidents.filter(ACTIVE);
  const past = incidents.filter((i) => !ACTIVE(i));
  return (
    <div>
      <PageHeader title={t('family.safety')} subtitle={t('family.safetySub')} icon={ShieldCheck} />
      <SeniorStatusCard />
      <Card className="mt-6" aria-labelledby="strip-h">
        <CardTitle id="strip-h" icon={CalendarCheck}>{t('family.checkinHistory')}</CardTitle>
        <CheckinStrip />
        <p className="mt-4 text-lg text-ink-2">{t('family.routine', { time: fmtHHMM(safety.checkinTime, lang), grace: safety.graceMinutes })}</p>
      </Card>
      {active.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-3xl font-bold">{t('family.activeIncidents')}</h2>
          <div className="space-y-5">{active.map((i) => <IncidentCard key={i.id} incident={i} />)}</div>
        </section>
      )}
      <section className="mt-8">
        <h2 className="mb-4 flex items-center gap-3 text-3xl font-bold"><History className="size-8 text-primary" aria-hidden />{t('family.pastAlerts')}</h2>
        {past.length ? <div className="space-y-5">{past.map((i) => <IncidentCard key={i.id} incident={i} readOnly />)}</div> : <EmptyState icon={History} title={t('family.noPastAlerts')} />}
      </section>
    </div>
  );
}
