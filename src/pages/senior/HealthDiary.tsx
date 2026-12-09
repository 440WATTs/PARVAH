import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HeartPulse, Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Card, CardTitle, EmptyState, IconButton, Notice, PageHeader, Segmented } from '../../components/ui';
import { confirmAction } from '../../components/ui/Dialog';
import { formatReading, PendingBadge } from '../../components/care/cards';
import { ReadingDialog } from '../../components/care/forms';
import { useApp } from '../../store/app';
import { useLang } from '../../lib/hooks';
import { daysAgo, fmtDate, fmtDateTime } from '../../lib/time';
import type { HealthReading, ReadingType } from '../../types';

type Range = '7' | '30' | '90' | 'all';

export function ReadingChart({ readings, type }: { readings: HealthReading[]; type: ReadingType }) {
  const { t } = useTranslation();
  const lang = useLang();
  const data = [...readings].sort((a, b) => a.at.localeCompare(b.at)).map((r) => ({
    at: fmtDate(r.at, lang, { day: 'numeric', month: 'short' }),
    systolic: r.systolic, diastolic: r.diastolic, value: r.value,
  }));
  if (data.length < 2) return null;
  const latest = readings.reduce((a, b) => (a.at > b.at ? a : b));
  return (
    <figure>
      <div role="img" aria-label={t('health.chartSummary', { count: readings.length, latest: formatReading(latest, lang) })} className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="#e3e9e5" vertical={false} />
            <XAxis dataKey="at" tick={{ fontSize: 15, fill: '#46574f' }} tickLine={false} axisLine={{ stroke: '#c9d3cd' }} />
            <YAxis tick={{ fontSize: 15, fill: '#46574f' }} tickLine={false} axisLine={false} width={48} domain={['auto', 'auto']} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #c9d3cd', fontSize: 16 }} />
            {type === 'bp' ? (
              <>
                <Legend wrapperStyle={{ fontSize: 16 }} />
                <Line type="monotone" dataKey="systolic" name={t('health.systolic')} stroke="#176b50" strokeWidth={3} dot={{ r: 4 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="diastolic" name={t('health.diastolic')} stroke="#1d5b86" strokeWidth={3} strokeDasharray="6 4" dot={{ r: 4 }} isAnimationActive={false} />
              </>
            ) : (
              <Line type="monotone" dataKey="value" name={t(`health.types.${type}`)} stroke="#176b50" strokeWidth={3} dot={{ r: 4 }} isAnimationActive={false} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{t('health.chartTitle', { type: t(`health.types.${type}`) })}</figcaption>
    </figure>
  );
}

export function ReadingList({ readings, editable, onEdit }: { readings: HealthReading[]; editable?: boolean; onEdit?: (r: HealthReading) => void }) {
  const { t } = useTranslation();
  const lang = useLang();
  const remove = useApp((s) => s.removeReading);
  return (
    <ul className="divide-y divide-line">
      {readings.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold">{formatReading(r, lang)}</p>
            <p className="text-base text-ink-2">
              {fmtDateTime(r.at, lang)} · {t(`health.contexts.${r.context}`)} · {t(`health.recorders.${r.recordedBy}`)}
            </p>
            {r.notes && <p className="text-base text-ink-2">{r.notes}</p>}
          </div>
          <PendingBadge sync={r.sync} />
          {editable && (
            <div className="flex gap-1">
              <IconButton label={t('common.edit')} icon={Pencil} onClick={() => onEdit?.(r)} />
              <IconButton label={t('common.remove')} icon={Trash2} className="text-error hover:bg-error-light"
                onClick={async () => (await confirmAction({ title: t('health.removeConfirm'), danger: true, confirmLabel: t('common.remove') })) && remove(r.id)} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export const filterReadings = (all: HealthReading[], type: ReadingType, range: Range) => {
  const from = range === 'all' ? '' : daysAgo(Number(range)).toISOString();
  return all.filter((r) => r.type === type && r.at >= from).sort((a, b) => b.at.localeCompare(a.at));
};

export default function HealthDiary() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const readings = useApp((s) => s.readings);
  const [type, setType] = useState<ReadingType>('bp');
  const [range, setRange] = useState<Range>('30');
  const [dialog, setDialog] = useState<HealthReading | 'new' | null>(null);
  useEffect(() => {
    const add = params.get('add') as ReadingType | null;
    if (add) {
      setType(add);
      setDialog('new');
      setParams({}, { replace: true });
    }
  }, [params, setParams]);
  const shown = filterReadings(readings, type, range);
  return (
    <div>
      <PageHeader title={t('health.title')} subtitle={t('health.subtitle')} icon={HeartPulse}
        action={<Button icon={Plus} onClick={() => setDialog('new')}>{t('health.add')}</Button>} />
      {readings.length === 0 ? (
        <EmptyState icon={HeartPulse} title={t('health.empty')} body={t('health.emptyBody')} action={<Button icon={Plus} onClick={() => setDialog('new')}>{t('health.add')}</Button>} />
      ) : (
        <>
          <div className="mb-6 grid gap-5 lg:grid-cols-2">
            <Segmented label={t('health.type')} value={type} onChange={setType} options={(['bp', 'sugar', 'weight'] as const).map((x) => ({ value: x, label: t(`health.types.${x}`) }))} />
            <Segmented label={t('health.period')} value={range} onChange={setRange} options={(['7', '30', '90', 'all'] as const).map((x) => ({ value: x, label: t(`health.range.${x}`) }))} />
          </div>
          <Card className="mb-6">
            <CardTitle icon={HeartPulse}>{t('health.chartTitle', { type: t(`health.types.${type}`) })}</CardTitle>
            {shown.length ? <ReadingChart readings={shown} type={type} /> : null}
            {shown.length === 0 && <p className="text-lg text-ink-2">{t('health.noneInRange')}</p>}
            <Notice tone="neutral" icon={Info} className="mt-4">{t('health.notDiagnosis')}</Notice>
          </Card>
          <Card>
            <CardTitle>{t('health.history')}</CardTitle>
            {shown.length ? <ReadingList readings={shown} editable onEdit={(r) => setDialog(r)} /> : <p className="text-lg text-ink-2">{t('health.noneInRange')}</p>}
          </Card>
        </>
      )}
      <ReadingDialog open={!!dialog} reading={dialog === 'new' ? null : dialog} initialType={type} onClose={() => setDialog(null)} />
    </div>
  );
}
