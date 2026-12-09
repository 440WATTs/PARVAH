import { useTranslation } from 'react-i18next';
import { BadgeCheck, HandHeart, Phone, Star, Users } from 'lucide-react';
import { Avatar, Badge, btn, Card, CardTitle, EmptyState, PageHeader } from '../../components/ui';
import { useApp } from '../../store/app';
import { useSeniorName } from '../../lib/hooks';
import { telHref } from '../../services/emergency';
import type { TrustedContact } from '../../types';

function Person({ c, label }: { c: TrustedContact; label?: string }) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5">
      <Avatar name={c.name} tone={c.priority === 'primary' ? 'primary' : 'warm'} />
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold">{c.name}</p>
        <p className="text-lg text-ink-2">{t(`circle.rel.${c.relationship}`)}{c.location && ` · ${c.location}`}</p>
        {label && <Badge tone={c.priority === 'primary' ? 'primary' : 'info'} icon={c.priority === 'primary' ? Star : undefined} className="mt-2">{label}</Badge>}
      </div>
      <a href={telHref(c.phone)} className={btn('secondary', 'md')}><Phone className="size-6" aria-hidden />{c.phone}</a>
    </li>
  );
}

export default function CareCircle() {
  const { t } = useTranslation();
  const name = useSeniorName();
  const contacts = useApp((s) => s.contacts);
  const family = useApp((s) => s.family);
  const volunteers = useApp((s) => s.volunteers);
  const visits = useApp((s) => s.visits);
  const primary = contacts.find((c) => c.priority === 'primary');
  const backup = contacts.find((c) => c.priority === 'backup');
  const others = contacts.filter((c) => c.priority === 'other');
  const involved = volunteers.filter((v) => visits.some((x) => x.volunteerId === v.id));
  const shownVols = involved.length ? involved : volunteers.filter((v) => v.verified);
  return (
    <div>
      <PageHeader title={t('family.circleTitle')} subtitle={t('family.circleSub', { name })} icon={Users} />
      {family?.name && (
        <Card className="mb-6 flex flex-wrap items-center gap-4 bg-primary-light/50">
          <Avatar name={family.name} />
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold">{family.name} <Badge tone="primary">{t('family.youLabel')}</Badge></p>
            <p className="text-lg text-ink-2">{family.relationship ? t(`circle.rel.${family.relationship}`) : ''}{family.location && ` · ${family.location}`}</p>
          </div>
        </Card>
      )}
      {contacts.length === 0 ? (
        <EmptyState icon={Users} title={t('circle.empty')} body={t('family.noSenior', { name })} />
      ) : (
        <Card aria-labelledby="cc-h">
          <CardTitle id="cc-h" icon={Users}>{t('circle.title')}</CardTitle>
          <ul className="space-y-3">
            {primary && <Person c={primary} label={t('family.primaryCaregiver')} />}
            {backup && <Person c={backup} label={t('family.backupCaregiver')} />}
          </ul>
          {others.length > 0 && (
            <>
              <h3 className="mb-3 mt-6 text-xl font-bold">{t('family.otherContacts')}</h3>
              <ul className="space-y-3">{others.map((c) => <Person key={c.id} c={c} />)}</ul>
            </>
          )}
        </Card>
      )}
      <Card className="mt-6" aria-labelledby="vol-h">
        <CardTitle id="vol-h" icon={HandHeart} tone="info">{t('family.volunteers')}</CardTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {shownVols.map((v) => (
            <li key={v.id} className="flex items-center gap-4 rounded-2xl border border-line p-4">
              <Avatar name={v.name} tone="info" size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold">{v.name}{v.isMe && ` (${t('common.you')})`}</p>
                <p className="text-base text-ink-2">{v.village} · {v.ward}</p>
              </div>
              <Badge tone={v.verified ? 'success' : 'warning'} icon={v.verified ? BadgeCheck : undefined}>{v.verified ? t('incident.verified') : t('incident.unverified')}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
