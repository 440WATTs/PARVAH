import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, CalendarCheck, ChevronDown, ExternalLink, FileText, Landmark, ListChecks, Phone, Search, Users } from 'lucide-react';
import { Badge, btn, Card, cx, EmptyState, Notice, PageHeader, TextInput } from '../../components/ui';
import { SCHEMES } from '../../data/schemes';
import { telHref } from '../../services/emergency';
import { useLang } from '../../lib/hooks';
import { fmtDate } from '../../lib/time';
import type { WelfareScheme } from '../../types';

const CATS = ['all', 'pension', 'health', 'devices', 'helpline', 'care'] as const;

export function WelfareSchemeCard({ s }: { s: WelfareScheme }) {
  const { t } = useTranslation();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  return (
    <Card as="article" aria-labelledby={`sch-${s.id}`}>
      <div className="flex flex-wrap items-start gap-4">
        <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary" aria-hidden><Landmark className="size-7" /></span>
        <div className="min-w-0 flex-1">
          <Badge tone="primary">{t(`schemes.cat.${s.category}`)}</Badge>
          <h2 id={`sch-${s.id}`} className="mt-2 text-2xl font-bold">{s.name[lang]}</h2>
          <p className="mt-2 text-lg text-ink-2">{s.description[lang]}</p>
          <p className="mt-2 flex items-center gap-2 text-lg"><Users className="size-5 shrink-0 text-ink-2" aria-hidden /><strong>{t('schemes.age')}:</strong> {s.ageCriteria}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" aria-expanded={open} onClick={() => setOpen((x) => !x)} className={btn('secondary', 'md')}>
          {open ? t('schemes.hide') : t('schemes.show')}<ChevronDown className={cx('size-5 transition-base', open && 'rotate-180')} aria-hidden />
        </button>
        {s.phone && <a href={telHref(s.phone)} className={btn('ghost', 'md')}><Phone className="size-6" aria-hidden />{t('schemes.contact')}: {s.phone}</a>}
      </div>
      {open && (
        <div className="mt-5 space-y-5 border-t border-line pt-5 animate-fade-up">
          {lang !== 'en' && <Notice tone="neutral">{t('schemes.english')}</Notice>}
          <div lang="en" className="space-y-5">
            <section><h3 className="flex items-center gap-2 text-xl font-bold"><Users className="size-5" aria-hidden />{t('schemes.eligibility')}</h3><p className="mt-1 text-lg">{s.eligibility}</p></section>
            <section><h3 className="text-xl font-bold">{t('schemes.benefits')}</h3><p className="mt-1 text-lg">{s.benefits}</p></section>
            <section><h3 className="flex items-center gap-2 text-xl font-bold"><FileText className="size-5" aria-hidden />{t('schemes.documents')}</h3>
              <ul className="mt-1 list-disc space-y-1 pl-6 text-lg">{s.documents.map((d) => <li key={d}>{d}</li>)}</ul></section>
            <section><h3 className="flex items-center gap-2 text-xl font-bold"><ListChecks className="size-5" aria-hidden />{t('schemes.howToApply')}</h3>
              <ol className="mt-1 list-decimal space-y-1 pl-6 text-lg">{s.howToApply.map((d) => <li key={d}>{d}</li>)}</ol></section>
            <section><h3 className="flex items-center gap-2 text-xl font-bold"><Building2 className="size-5" aria-hidden />{t('schemes.department')}</h3><p className="mt-1 text-lg">{s.department}</p></section>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href={s.portal} target="_blank" rel="noopener noreferrer" className={btn('primary', 'md')}>{t('schemes.portal')}<ExternalLink className="size-5" aria-hidden /></a>
            <span className="flex items-center gap-2 text-base text-ink-2"><CalendarCheck className="size-5" aria-hidden />{t('schemes.reviewed', { date: fmtDate(s.lastReviewed, lang) })}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function Schemes() {
  const { t } = useTranslation();
  const lang = useLang();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]>('all');
  const needle = q.trim().toLowerCase();
  const shown = SCHEMES.filter((s) => (cat === 'all' || s.category === cat) &&
    (!needle || [s.name.en, s.name[lang], s.description.en, s.description[lang], s.eligibility, s.benefits].join(' ').toLowerCase().includes(needle)));
  return (
    <div>
      <PageHeader title={t('schemes.title')} subtitle={t('schemes.subtitle')} icon={Landmark} />
      <Notice tone="info" className="mb-6">{t('schemes.disclaimer')}</Notice>
      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="relative">
          <TextInput type="search" label={t('schemes.search')} value={q} onChange={(e) => setQ(e.target.value)} className="pl-12" />
          <Search className="pointer-events-none absolute bottom-4 left-4 size-6 text-ink-2" aria-hidden />
        </div>
      </div>
      <div role="group" aria-label={t('schemes.search')} className="mb-6 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
            className={cx('min-h-12 cursor-pointer rounded-full border-2 px-5 text-base font-bold transition-base', cat === c ? 'border-primary bg-primary text-white' : 'border-line-strong bg-surface hover:border-primary')}>
            {t(`schemes.cat.${c}`)}
          </button>
        ))}
      </div>
      {shown.length ? <div className="grid gap-5">{shown.map((s) => <WelfareSchemeCard key={s.id} s={s} />)}</div> : <EmptyState icon={Search} title={t('schemes.noResults')} />}
    </div>
  );
}
