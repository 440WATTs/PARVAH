import { useTranslation } from 'react-i18next';
import { UserRound } from 'lucide-react';
import { Card, PageHeader } from '../../components/ui';
import { VolunteerForm } from './VolunteerSetup';

export default function VolunteerProfile() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t('volunteer.profileTitle')} icon={UserRound} />
      <Card><VolunteerForm onDone={() => {}} submitLabel={t('common.save')} /></Card>
    </div>
  );
}
