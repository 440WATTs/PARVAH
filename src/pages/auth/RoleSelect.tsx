import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, HandHeart, HeartHandshake, UserRound } from 'lucide-react';
import { SetupLayout } from '../../components/layout/AuthLayout';
import { Badge, cx } from '../../components/ui';
import { useApp } from '../../store/app';
import type { Role } from '../../types';

export default function RoleSelect() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const roles = useApp((s) => s.roles);
  const addRole = useApp((s) => s.addRole);
  const onboarding = useApp((s) => s.onboarding);
  const family = useApp((s) => s.family);
  const myVolunteerId = useApp((s) => s.myVolunteerId);

  const choose = (r: Role) => {
    addRole(r);
    if (r === 'senior') navigate(onboarding.finished ? '/senior' : `/onboarding/${onboarding.lastStep || 1}`);
    if (r === 'family') navigate(family ? '/family' : '/setup/family');
    if (r === 'volunteer') navigate(myVolunteerId ? '/volunteer' : '/setup/volunteer');
  };

  const options: { role: Role; icon: typeof UserRound; tone: string }[] = [
    { role: 'senior', icon: UserRound, tone: 'bg-primary-light text-primary' },
    { role: 'family', icon: HeartHandshake, tone: 'bg-warning-light text-warning' },
    { role: 'volunteer', icon: HandHeart, tone: 'bg-info-light text-info' },
  ];

  return (
    <SetupLayout>
      <h1 className="text-4xl font-bold tracking-tight">{t('roles.title')}</h1>
      <p className="mt-3 text-lg text-ink-2">{t('roles.subtitle')}</p>
      <ul className="mt-8 space-y-4">
        {options.map(({ role, icon: Icon, tone }) => (
          <li key={role}>
            <button
              type="button"
              onClick={() => choose(role)}
              className="card group flex w-full cursor-pointer items-center gap-5 p-6 text-left transition-base hover:border-primary hover:shadow-md sm:p-7"
            >
              <span className={cx('inline-flex size-16 shrink-0 items-center justify-center rounded-2xl', tone)} aria-hidden><Icon className="size-9" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-2xl font-bold">
                  {t(`roles.${role}`)}
                  {roles.includes(role) && <Badge tone="success">{t('roles.active')}</Badge>}
                </span>
                <span className="mt-1 block text-lg text-ink-2">{t(`roles.${role}Desc`)}</span>
              </span>
              <ArrowRight className="size-7 shrink-0 text-primary transition-base group-hover:translate-x-1" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </SetupLayout>
  );
}
