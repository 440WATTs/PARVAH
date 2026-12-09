import { useTranslation } from 'react-i18next';
import { Footprints } from 'lucide-react';
import { EmptyState, PageHeader } from '../../components/ui';
import { useMyVisits, VisitRequestCard } from './shared';

export default function MyVisits() {
  const { t } = useTranslation();
  const visits = useMyVisits();
  const active = visits.filter((v) => v.status === 'accepted' || v.status === 'arrived');
  const done = visits.filter((v) => v.status === 'completed');
  return (
    <div>
      <PageHeader title={t('volunteer.visits')} subtitle={t('volunteer.visitsSub')} icon={Footprints} />
      {!active.length && !done.length && <EmptyState icon={Footprints} title={t('volunteer.noVisits')} body={t('volunteer.noRequestsBody')} />}
      {active.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-4 text-3xl font-bold">{t('volunteer.active')}</h2>
          <ul className="space-y-5">{active.map((v) => <VisitRequestCard key={v.id} v={v} compact />)}</ul>
        </section>
      )}
      {done.length > 0 && (
        <section>
          <h2 className="mb-4 text-3xl font-bold">{t('volunteer.completed')}</h2>
          <ul className="space-y-5">{done.map((v) => <VisitRequestCard key={v.id} v={v} compact />)}</ul>
        </section>
      )}
    </div>
  );
}
