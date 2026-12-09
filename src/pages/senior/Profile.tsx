import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Circle as CircleIcon, Pencil, Smartphone, UserRound } from 'lucide-react';
import { Avatar, Badge, btn, Card, PageHeader } from '../../components/ui';
import { useApp } from '../../store/app';
import { profileCompletion } from '../../store/selectors';

export default function Profile() {
  const { t } = useTranslation();
  const state = useApp();
  const { sections, count, total } = profileCompletion(state);
  const s = state.senior;
  const counts: Record<string, number | undefined> = { medicines: state.medications.length, circle: state.contacts.length, doctors: state.doctors.length };
  return (
    <div>
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} icon={UserRound} />
      <Card className="mb-6 flex flex-wrap items-center gap-5">
        <Avatar name={s.fullName || '?'} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-3xl font-bold">{s.fullName || t('common.notSet')}</p>
          <p className="text-lg text-ink-2">{[s.age && t('common.years', { count: s.age }), s.village, s.ward].filter(Boolean).join(' · ')}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-lg">
            <Smartphone className="size-5" aria-hidden />
            {state.session?.phone ? `${state.session.countryCode} ${state.session.phone}` : t('profile.noPhone')}
            {state.session?.phone && !state.session.phoneVerified && <Badge tone="warning">{t('profile.unverified')}</Badge>}
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <p className="text-lg font-bold">{t('profile.completion', { count, total })}</p>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-line sm:w-56" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${(count / total) * 100}%` }} />
          </div>
        </div>
      </Card>
      <ul className="grid gap-4 md:grid-cols-2">
        {sections.map((sec) => (
          <li key={sec.key} className="card flex items-center gap-4 p-5">
            {sec.done ? <CircleCheck className="size-8 shrink-0 text-success" aria-hidden /> : <CircleIcon className="size-8 shrink-0 text-line-strong" aria-hidden />}
            <div className="min-w-0 flex-1">
              <p className="text-xl font-bold">{t(`profile.sections.${sec.key}`)}</p>
              <p className="text-base text-ink-2">
                {sec.done ? t('profile.complete') : t('profile.incomplete')}
                {counts[sec.key] ? ` · ${t('profile.items', { count: counts[sec.key] })}` : ''}
              </p>
            </div>
            <Link to={`/onboarding/${sec.step}?from=profile`} className={btn(sec.done ? 'secondary' : 'primary', 'sm')}>
              <Pencil className="size-5" aria-hidden /> {sec.done ? t('common.edit') : t('common.add')}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
