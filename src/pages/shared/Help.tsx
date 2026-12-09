import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Accessibility, Ambulance, BookOpen, ChevronDown, CircleHelp, HandHeart, Languages, LifeBuoy, Phone, Siren, UserRound } from 'lucide-react';
import { Badge, btn, Card, CardTitle, cx, PageHeader } from '../../components/ui';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';
import { useApp } from '../../store/app';

export default function Help() {
  const { t } = useTranslation();
  const role = useApp((s) => s.activeRole);
  const faqs = t('help.faqs', { returnObjects: true }) as { q: string; a: string }[];
  const guides = t('help.guides', { returnObjects: true }) as { title: string; steps: string[] }[];
  const numbers = [
    { n: EMERGENCY_NUMBERS.emergency, title: t('help.n112'), desc: t('help.n112Desc'), icon: Siren, emergency: true },
    { n: EMERGENCY_NUMBERS.ambulance, title: t('help.n108'), desc: t('help.n108Desc'), icon: Ambulance, emergency: true },
    { n: EMERGENCY_NUMBERS.elderline, title: t('help.n14567'), desc: t('help.n14567Desc'), icon: HandHeart, emergency: false },
  ];
  return (
    <div>
      <PageHeader title={t('help.title')} subtitle={t('help.subtitle')} icon={LifeBuoy} />
      <section aria-labelledby="num-h" className="mb-8">
        <h2 id="num-h" className="mb-4 text-3xl font-bold">{t('help.emergencyTitle')}</h2>
        <ul className="grid gap-4 lg:grid-cols-3">
          {numbers.map((x) => (
            <li key={x.n} className={cx('card flex flex-col p-6', x.emergency ? 'border-2 border-error/50' : 'border-2 border-info/40')}>
              <div className="flex items-center gap-3">
                <span className={cx('inline-flex size-12 items-center justify-center rounded-xl', x.emergency ? 'bg-error-light text-error' : 'bg-info-light text-info')} aria-hidden><x.icon className="size-7" /></span>
                <Badge tone={x.emergency ? 'error' : 'info'}>{x.emergency ? t('help.emergencyLabel') : t('help.generalLabel')}</Badge>
              </div>
              <p className="mt-4 text-2xl font-bold">{x.title}</p>
              <p className="mb-5 mt-2 flex-1 text-lg text-ink-2">{x.desc}</p>
              <a href={telHref(x.n)} className={btn(x.emergency ? 'danger' : 'secondary', 'lg', true)}><Phone className="size-7" aria-hidden />{t('help.callNow', { number: x.n })}</a>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="faq-h">
          <CardTitle id="faq-h" icon={CircleHelp}>{t('help.faqTitle')}</CardTitle>
          <div className="divide-y divide-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-2">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold">
                  {f.q}<ChevronDown className="size-6 shrink-0 transition-base group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-3 text-lg text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </Card>
        <Card aria-labelledby="guide-h">
          <CardTitle id="guide-h" icon={BookOpen}>{t('help.guidesTitle')}</CardTitle>
          <div className="space-y-5">
            {guides.map((g) => (
              <section key={g.title}>
                <h3 className="text-xl font-bold">{g.title}</h3>
                <ol className="mt-2 space-y-2">
                  {g.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 text-lg">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light font-bold text-primary-dark" aria-hidden>{i + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6" aria-labelledby="sup-h">
        <CardTitle id="sup-h" icon={LifeBuoy}>{t('help.supportTitle')}</CardTitle>
        <p className="text-lg text-ink-2">{t('help.supportBody')}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/settings" className={btn('secondary', 'md')}><Accessibility className="size-6" aria-hidden />{t('help.accessibility')}</Link>
          <Link to="/settings#language" className={btn('secondary', 'md')}><Languages className="size-6" aria-hidden />{t('help.language')}</Link>
          {role === 'senior' && <Link to="/senior/profile" className={btn('secondary', 'md')}><UserRound className="size-6" aria-hidden />{t('help.profile')}</Link>}
        </div>
      </Card>
    </div>
  );
}
