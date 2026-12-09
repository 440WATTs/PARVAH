import { useTranslation } from 'react-i18next';
import { History, Info, ListChecks, Pill } from 'lucide-react';
import { Badge, Card, CardTitle, Notice, PageHeader } from '../../components/ui';
import { DoseRow, MedicineManager } from '../../components/care/cards';
import { useApp } from '../../store/app';
import { dosesFor, sharedOnly } from '../../store/selectors';
import { useLang, useNow } from '../../lib/hooks';
import { dayKey, daysAgo, fmtDate, fmtHHMM } from '../../lib/time';

export function DoseHistory({ days = 7, shared = false }: { days?: number; shared?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const meds = useApp((s) => s.medications);
  const allLogs = useApp((s) => s.medLogs);
  const logs = shared ? sharedOnly(allLogs) : allLogs;
  const rows = Array.from({ length: days }, (_, i) => dayKey(daysAgo(i + 1, now)))
    .map((d) => ({ day: d, doses: dosesFor(meds, logs, d, now) }))
    .filter((r) => r.doses.length);
  if (!rows.length) return <p className="text-lg text-ink-2">{t('meds.historyEmpty')}</p>;
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.day}>
          <p className="mb-2 text-lg font-bold">{fmtDate(r.day, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <ul className="flex flex-wrap gap-2">
            {r.doses.map((d) => (
              <li key={d.med.id + d.time}>
                <Badge tone={d.status === 'taken' ? 'success' : d.status === 'skipped' ? 'warning' : 'neutral'}>
                  {d.med.name} · {fmtHHMM(d.time, lang)} · {t(`meds.status.${d.status}`)}
                </Badge>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export default function Medicines() {
  const { t } = useTranslation();
  const now = useNow();
  const meds = useApp((s) => s.medications);
  const logs = useApp((s) => s.medLogs);
  const today = dayKey(now);
  const doses = dosesFor(meds, logs, today, now);
  return (
    <div>
      <PageHeader title={t('meds.title')} subtitle={t('meds.subtitle')} icon={Pill} />
      {meds.length > 0 && (
        <Card className="mb-6" aria-labelledby="today-h">
          <CardTitle id="today-h" icon={ListChecks}>{t('meds.today')}</CardTitle>
          {doses.length ? <ul className="space-y-4">{doses.map((d) => <DoseRow key={d.med.id + d.time} dose={d} day={today} />)}</ul> : <p className="text-lg text-ink-2">{t('meds.noneToday')}</p>}
          <Notice tone="neutral" icon={Info} className="mt-5">{t('meds.selfReported')}</Notice>
        </Card>
      )}
      <section aria-labelledby="all-h" className="mb-6">
        <h2 id="all-h" className="mb-4 text-3xl font-bold">{t('meds.all')}</h2>
        <MedicineManager />
        <p className="mt-4 text-base text-ink-2">{t('meds.disclaimer')}</p>
      </section>
      {meds.length > 0 && (
        <Card aria-labelledby="hist-h">
          <CardTitle id="hist-h" icon={History}>{t('meds.history')}</CardTitle>
          <DoseHistory />
        </Card>
      )}
    </div>
  );
}
