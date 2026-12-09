import { useTranslation } from 'react-i18next';
import { ClipboardList } from 'lucide-react';
import { EmptyState, PageHeader } from '../../components/ui';
import { useMyVisits, VisitRequestCard } from './shared';

export default function VisitRequests() {
  const { t } = useTranslation();
  const pending = useMyVisits().filter((v) => v.status === 'assigned');
  return (
    <div>
      <PageHeader title={t('volunteer.requests')} subtitle={t('volunteer.requestsSub')} icon={ClipboardList} />
      {pending.length ? (
        <ul className="space-y-5">{pending.map((v) => <VisitRequestCard key={v.id} v={v} />)}</ul>
      ) : (
        <EmptyState icon={ClipboardList} title={t('volunteer.noRequests')} body={t('volunteer.noRequestsBody')} />
      )}
    </div>
  );
}
