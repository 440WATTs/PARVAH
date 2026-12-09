import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, HeartHandshake, Pill, ShieldCheck, Users } from 'lucide-react';
import { Logo } from '../ui';
import { LanguageSelector } from './Menu';

/** Calm landscape of layered hills with a home and a connected care circle. */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 520 360" className="h-auto w-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f7d5f" />
          <stop offset="1" stopColor="#2c8f6d" />
        </linearGradient>
      </defs>
      <rect width="520" height="360" rx="28" fill="url(#sky)" />
      <circle cx="400" cy="92" r="40" fill="#f6d78b" opacity="0.9" />
      <circle cx="400" cy="92" r="62" fill="#f6d78b" opacity="0.15" />
      {/* distant snow peaks */}
      <path d="M0 210 L80 130 L120 160 L190 92 L250 150 L300 118 L370 176 L430 140 L520 200 V360 H0Z" fill="#5fae8f" opacity="0.55" />
      <path d="M190 92 L172 110 L183 108 L190 116 L198 106 L208 110Z" fill="#eef6f2" />
      <path d="M300 118 L287 131 L297 129 L303 136 L310 128 L316 131Z" fill="#eef6f2" />
      {/* prayer flags */}
      <path d="M40 160 Q130 190 230 150" stroke="#e6f2ec" strokeWidth="1.5" fill="none" opacity="0.7" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const x = 52 + i * 22;
        const y = 165 + Math.sin(i / 2.2) * 8 - i * 1.2;
        const c = ['#f2c14e', '#e6f2ec', '#e07a5f', '#7fb7e0', '#9fd6b5'][i % 5];
        return <rect key={i} x={x} y={y} width="12" height="15" rx="2" fill={c} opacity="0.9" transform={`rotate(${8 - i * 2} ${x} ${y})`} />;
      })}
      {/* hills */}
      <path d="M0 250 Q120 190 250 236 T520 222 V360 H0Z" fill="#176b50" />
      <path d="M0 300 Q160 250 300 290 T520 280 V360 H0Z" fill="#104d3b" />
      {/* terraced lines */}
      <path d="M20 318 Q160 282 300 312" stroke="#2c8f6d" strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M60 338 Q200 306 340 334" stroke="#2c8f6d" strokeWidth="2" fill="none" opacity="0.5" />
      {/* home */}
      <g transform="translate(206 196)">
        <rect x="0" y="24" width="64" height="44" rx="4" fill="#f8faf8" />
        <path d="M-8 28 L32 0 L72 28Z" fill="#b8563f" />
        <rect x="24" y="42" width="16" height="26" rx="2" fill="#176b50" />
        <rect x="8" y="36" width="11" height="11" rx="2" fill="#f6d78b" />
        <rect x="45" y="36" width="11" height="11" rx="2" fill="#f6d78b" />
      </g>
      {/* care circle */}
      <circle cx="238" cy="232" r="96" fill="none" stroke="#e6f2ec" strokeWidth="1.5" strokeDasharray="4 7" opacity="0.6" />
      {[
        [142, 232, 'D'],
        [318, 180, 'S'],
        [300, 306, 'V'],
      ].map(([x, y, l]) => (
        <g key={String(l)}>
          <circle cx={Number(x)} cy={Number(y)} r="19" fill="#f8faf8" />
          <text x={Number(x)} y={Number(y) + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#104d3b" fontFamily="Atkinson Hyperlegible, sans-serif">{l}</text>
        </g>
      ))}
    </svg>
  );
}

export function BrandPanel() {
  const { t } = useTranslation();
  const pillars = [
    { icon: ShieldCheck, title: t('welcome.pillarSafety'), desc: t('welcome.pillarSafetyDesc') },
    { icon: Pill, title: t('welcome.pillarHealth'), desc: t('welcome.pillarHealthDesc') },
    { icon: Users, title: t('welcome.pillarCircle'), desc: t('welcome.pillarCircleDesc') },
  ];
  return (
    <div className="relative flex flex-col overflow-hidden bg-primary-dark px-6 py-8 text-white sm:px-10 lg:min-h-dvh lg:py-12 xl:px-16">
      <div className="pointer-events-none absolute -right-40 -top-40 size-[30rem] rounded-full bg-primary opacity-50 blur-3xl" aria-hidden />
      <div className="relative">
        <Logo size="lg" inverse />
      </div>
      <div className="relative mt-8 lg:mt-12">
        <p className="text-4xl font-bold leading-tight xl:text-5xl">{t('app.tagline')}</p>
        <p className="mt-4 max-w-lg text-xl text-white/85">{t('app.support')}</p>
      </div>
      <div className="relative mt-8 hidden max-w-xl sm:block">
        <HeroIllustration />
        <div className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-ink shadow-lg">
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-success-light text-success"><CircleCheck className="size-6" aria-hidden /></span>
          <span className="leading-tight">
            <span className="block text-base font-bold">{t('welcome.heroCheckin')}</span>
            <span className="block text-base text-ink-2">{t('welcome.heroCheckinTime')}</span>
          </span>
        </div>
        <div className="absolute -top-4 right-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-ink shadow-lg">
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-light text-primary"><HeartHandshake className="size-6" aria-hidden /></span>
          <span className="text-base font-bold leading-tight">{t('welcome.heroCircle')}</span>
        </div>
      </div>
      <ul className="relative mt-12 hidden gap-5 lg:grid xl:grid-cols-3">
        {pillars.map((p) => (
          <li key={p.title} className="flex gap-3 xl:flex-col">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white"><p.icon className="size-6" aria-hidden /></span>
            <span>
              <span className="block text-lg font-bold">{p.title}</span>
              <span className="block text-base text-white/80">{p.desc}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="relative mt-auto hidden pt-10 text-base text-white/70 lg:block">{t('welcome.region')}</p>
    </div>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <header><BrandPanel /></header>
      <main id="main" className="relative flex flex-col px-5 py-8 sm:px-10 lg:min-h-dvh lg:justify-center lg:py-12 xl:px-20">
        <div className="absolute right-4 top-4 hidden lg:block">
          <LanguageSelector />
        </div>
        <div className="mx-auto w-full max-w-lg">{children}</div>
      </main>
    </div>
  );
}

/** Lightweight top bar for role selection, onboarding and setup */
export function SetupLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <div className="flex items-center gap-2">
            {aside}
            <LanguageSelector />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">{children}</main>
    </div>
  );
}
