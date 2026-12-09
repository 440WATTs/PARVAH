import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, ChevronRight, Landmark, LifeBuoy, Lock, Mic, Settings, Stethoscope, UserRound, type LucideIcon } from 'lucide-react';
import { PageHeader } from '../../components/ui';

export default function More() {
  const { t } = useTranslation();
  const tiles: { to: string; icon: LucideIcon; title: string; desc: string }[] = [
    { to: '/senior/profile', icon: UserRound, title: t('more.profile'), desc: t('more.profileDesc') },
    { to: '/senior/appointments', icon: CalendarClock, title: t('nav.appointments'), desc: t('appt.subtitle') },
    { to: '/senior/doctors', icon: Stethoscope, title: t('nav.doctors'), desc: t('more.doctorsDesc') },
    { to: '/voice', icon: Mic, title: t('nav.voice'), desc: t('more.voiceDesc') },
    { to: '/schemes', icon: Landmark, title: t('nav.schemes'), desc: t('more.schemesDesc') },
    { to: '/help', icon: LifeBuoy, title: t('nav.help'), desc: t('more.helpDesc') },
    { to: '/settings', icon: Settings, title: t('nav.settings'), desc: t('more.settingsDesc') },
    { to: '/settings#privacy', icon: Lock, title: t('more.privacy'), desc: t('more.privacyDesc') },
  ];
  return (
    <div>
      <PageHeader title={t('more.title')} subtitle={t('more.subtitle')} />
      <ul className="grid gap-4 md:grid-cols-2">
        {tiles.map((x) => (
          <li key={x.to}>
            <Link to={x.to} className="card flex h-full items-center gap-5 p-6 transition-base hover:border-primary">
              <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary" aria-hidden><x.icon className="size-7" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xl font-bold">{x.title}</span>
                <span className="block text-lg text-ink-2">{x.desc}</span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-primary" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
