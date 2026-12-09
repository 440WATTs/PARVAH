import { useTranslation } from 'react-i18next';
import { CalendarCheck, FileText, HeartPulse, Pill, Printer, ShieldAlert } from 'lucide-react';
import { Button, Card, CardTitle, PageHeader } from '../../components/ui';
import { ActivityList } from '../../components/care/cards';
import { CheckinStrip } from './Safety';
import { familyActivity } from './Overview';
import { useApp } from '../../store/app';
import { dosesFor, hasConsent, sharedOnly } from '../../store/selectors';
import { useLang, useNow, useSeniorName } from '../../lib/hooks';
import { dayKey, daysAgo, fmtDateTime, fmtNumber } from '../../lib/time';

function Stat({ icon: Icon, label, value }: { icon: typeof Pill; label: string; value: string }) {
  return (
    <Card className="!p-5">
      <Icon className="size-7 text-primary" aria-hidden />
      <p className="mt-3 text-lg text-ink-2">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </Card>
  );
}

export default function Reports() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const name = useSeniorName();
  const s = useApp();
  const days = Array.from({ length: 7 }, (_, i) => dayKey(daysAgo(i, now)));
  const checkins = sharedOnly(s.checkins);
  const daysChecked = days.filter((d) => checkins.some((c) => dayKey(c.at) === d)).length;
  const logs = sharedOnly(s.medLogs);
  const doses = days.flatMap((d) => dosesFor(s.medications, logs, d, now));
  const count = (st: string) => fmtNumber(doses.filter((d) => d.status === st).length, lang);
  const from = daysAgo(7, now).toISOString();
  const readings = sharedOnly(s.readings).filter((r) => r.at >= from).length;
  const alerts = sharedOnly(s.incidents).filter((i) => i.createdAt >= from).length;
  return (
    <div>
      <PageHeader title={t('family.reportsTitle')} subtitle={`${name} · ${t('family.reportsSub')}`} icon={FileText}
        action={<Button variant="secondary" icon={Printer} onClick={() => window.print()} className="no-print">{t('family.print')}</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={CalendarCheck} label={t('checkin.title')} value={t('family.daysChecked', { count: daysChecked })} />
        <Stat icon={Pill} label={t('family.doses')} value={hasConsent(s, 'familyMeds') ? `${count('taken')} ${t('meds.status.taken')} · ${count('skipped')} ${t('meds.status.skipped')}` : '—'} />
        <Stat icon={HeartPulse} label={t('family.readingsCount')} value={hasConsent(s, 'familyReadings') ? fmtNumber(readings, lang) : '—'} />
        <Stat icon={ShieldAlert} label={t('family.alerts')} value={fmtNumber(alerts, lang)} />
      </div>
      {hasConsent(s, 'familyMeds') && doses.length > 0 && (
        <p className="mt-3 text-base text-ink-2">{t('meds.status.not_confirmed')}: {count('not_confirmed')} · {t('meds.notConfirmedHint')}</p>
      )}
      <Card className="mt-6">
        <CardTitle icon={CalendarCheck}>{t('family.checkinHistory')}</CardTitle>
        <CheckinStrip days={7} />
      </Card>
      <Card className="mt-6">
        <CardTitle>{t('family.activity')}</CardTitle>
        <ActivityList items={familyActivity(s).filter((a) => a.at >= from)} limit={40} />
      </Card>
      <p className="mt-4 text-base text-ink-2">{t('family.generated', { time: fmtDateTime(now, lang) })} · {t('family.selfReported', { name })}</p>
    </div>
  );
}
