import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, ClipboardList, Footprints, HandHeart, ShieldCheck } from 'lucide-react';
import { Avatar, Badge, btn, Card, CardTitle, cx, Toggle } from '../../components/ui';
import { useApp } from '../../store/app';
import { useMyVisits, VisitRequestCard } from './shared';

export default function VolunteerHome() {
  const { t } = useTranslation();
  const me = useApp((s) => s.volunteers.find((v) => v.id === s.myVolunteerId));
  const setAvailable = useApp((s) => s.setVolunteerAvailable);
  const visits = useMyVisits();
  const pending = visits.filter((v) => v.status === 'assigned');
  const active = visits.filter((v) => v.status === 'accepted' || v.status === 'arrived');
  const completed = visits.filter((v) => v.status === 'completed');
  if (!me) return <Link to="/setup/volunteer" className={btn('primary', 'lg')}>{t('volunteer.setupTitle')}</Link>;
  const stats = [
    { k: 'pending', n: pending.length, icon: ClipboardList, to: '/volunteer/requests' },
    { k: 'active', n: active.length, icon: Footprints, to: '/volunteer/visits' },
    { k: 'completed', n: completed.length, icon: BadgeCheck, to: '/volunteer/visits' },
  ];
  return (
    <div>
      <header className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t('volunteer.greeting', { name: me.name.split(' ')[0] })}</h1>
        <p className="mt-2 text-xl text-ink-2">{t('volunteer.homeSub')}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="flex flex-wrap items-center gap-5">
          <Avatar name={me.name} size="lg" tone="info" />
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold">{me.name}</p>
            <p className="text-lg text-ink-2">{[me.village, me.ward].filter(Boolean).join(' · ')}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone={me.verified ? 'success' : 'warning'} icon={ShieldCheck}>{me.verified ? t('volunteer.verified') : t('incident.unverified')}</Badge>
              {me.skills.map((s) => <Badge key={s}>{t(`volunteer.skill.${s}`)}</Badge>)}
            </div>
          </div>
        </Card>
        <Toggle label={t('volunteer.available')} desc={me.available ? t('volunteer.availableOn') : t('volunteer.availableOff')} checked={me.available} onChange={setAvailable} />
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <li key={s.k}>
            <Link to={s.to} className={cx('card flex items-center gap-4 p-5 transition-base hover:border-primary', s.k === 'pending' && s.n > 0 && 'border-2 border-primary')}>
              <s.icon className="size-8 text-primary" aria-hidden />
              <span>
                <span className="block text-4xl font-bold">{s.n}</span>
                <span className="block text-lg text-ink-2">{t(`volunteer.stats.${s.k}`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="mt-8">
        <CardTitle icon={HandHeart} tone="info">{pending.length ? t('volunteer.requests') : t('volunteer.current')}</CardTitle>
        {pending.length || active.length ? (
          <ul className="space-y-5">{[...pending, ...active].map((v) => <VisitRequestCard key={v.id} v={v} compact />)}</ul>
        ) : (
          <p className="text-lg text-ink-2">{t('volunteer.noRequestsBody')}</p>
        )}
      </section>
    </div>
  );
}
