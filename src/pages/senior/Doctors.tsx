import { useTranslation } from 'react-i18next';
import { Stethoscope } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import { DoctorManager } from '../../components/care/cards';

export default function Doctors() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t('doctors.title')} subtitle={t('doctors.subtitle')} icon={Stethoscope} />
      <DoctorManager />
    </div>
  );
}
