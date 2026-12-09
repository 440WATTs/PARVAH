import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Users } from 'lucide-react';
import { btn, Card, PageHeader } from '../../components/ui';
import { ContactManager } from '../../components/care/cards';

export default function Circle() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t('circle.title')} subtitle={t('circle.subtitle')} icon={Users} />
      <ContactManager />
      <Card className="mt-8 flex flex-wrap items-center gap-5 bg-primary-light/50">
        <Lock className="size-8 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{t('circle.sharingTitle')}</p>
          <p className="text-lg text-ink-2">{t('circle.sharingBody')}</p>
        </div>
        <Link to="/settings#privacy" className={btn('secondary', 'md')}>{t('circle.manageSharing')}</Link>
      </Card>
      <p className="mt-4 text-base text-ink-2">{t('circle.notInvited')}</p>
    </div>
  );
}
