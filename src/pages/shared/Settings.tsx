import { useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Accessibility, CloudUpload, Languages, Lock, LogOut, RotateCcw, Settings as SettingsIcon, ShieldCheck, Trash2, UserRound, Volume2, Wifi, WifiOff } from 'lucide-react';
import { Badge, Button, Card, CardTitle, KeyValue, Notice, PageHeader, Segmented, Toggle } from '../../components/ui';
import { confirmAction } from '../../components/ui/Dialog';
import { LanguagePills } from '../../components/layout/Menu';
import { ConsentFields, SafetyFields } from '../onboarding/Onboarding';
import { speech } from '../../services/speech';
import { db } from '../../services/db';
import { useApp } from '../../store/app';
import { pendingRecords } from '../../store/selectors';
import { usePrefs, useUi, type Prefs } from '../../store/prefs';
import { useLang, useOnline, useSeniorName } from '../../lib/hooks';
import { fmtDateTime, fmtRelative } from '../../lib/time';

function Section({ id, icon, title, children, desc }: { id: string; icon: typeof Lock; title: string; desc?: string; children: ReactNode }) {
  return (
    <Card id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28">
      <CardTitle id={`${id}-h`} icon={icon}>{title}</CardTitle>
      {desc && <p className="-mt-2 mb-5 text-lg text-ink-2">{desc}</p>}
      {children}
    </Card>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const lang = useLang();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const prefs = usePrefs();
  const toast = useUi((s) => s.toast);
  const networkOnline = useUi((s) => s.networkOnline);
  const online = useOnline();
  const s = useApp();
  const pending = pendingRecords(s);
  const name = useSeniorName();
  const isSenior = s.activeRole === 'senior';

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const set = <K extends keyof Prefs>(k: K) => (v: Prefs[K]) => prefs.set({ [k]: v } as Partial<Prefs>);
  const readPage = () => {
    const main = document.getElementById('main');
    if (main) speech.speak(main.innerText, lang, prefs.speechRate);
  };
  const syncNow = async () => {
    const n = await s.flushQueue();
    toast(t('settings.syncDone', { count: n }));
  };

  return (
    <div>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} icon={SettingsIcon} />
      <div className="space-y-6">
        <Section id="accessibility" icon={Accessibility} title={t('settings.accessibility')}>
          <div className="space-y-6">
            <Segmented label={t('settings.textSize')} value={prefs.textSize} onChange={set('textSize')} options={(['small', 'normal', 'large', 'xl'] as const).map((v) => ({ value: v, label: t(`settings.sizes.${v}`) }))} />
            <p className="rounded-xl bg-bg p-4 text-xl">{t('settings.preview')}</p>
            <div className="grid gap-6 lg:grid-cols-2">
              <Segmented label={t('settings.contrast')} value={prefs.contrast} onChange={set('contrast')} options={(['standard', 'high'] as const).map((v) => ({ value: v, label: t(`settings.contrasts.${v}`) }))} />
              <Segmented label={t('settings.motion')} value={prefs.motion} onChange={set('motion')} options={(['normal', 'reduced'] as const).map((v) => ({ value: v, label: t(`settings.motions.${v}`) }))} />
              <Segmented label={t('settings.spacing')} value={prefs.spacing} onChange={set('spacing')} options={(['normal', 'relaxed'] as const).map((v) => ({ value: v, label: t(`settings.spacings.${v}`) }))} />
              <div>
                <Segmented label={t('settings.focus')} value={prefs.focus} onChange={set('focus')} options={(['standard', 'strong'] as const).map((v) => ({ value: v, label: t(`settings.focuses.${v}`) }))} />
                <p className="mt-2 text-base text-ink-2">{t('settings.focusHint')}</p>
              </div>
            </div>
            <div className="border-t border-line pt-6">
              <h3 className="mb-4 flex items-center gap-2 text-xl font-bold"><Volume2 className="size-6" aria-hidden />{t('settings.voice')}</h3>
              {speech.supported() ? (
                <>
                  <label htmlFor="rate" className="text-lg font-bold">{t('settings.speechRate')}: {prefs.speechRate.toFixed(2)}×</label>
                  <input id="rate" type="range" min={0.6} max={1.4} step={0.05} value={prefs.speechRate} onChange={(e) => prefs.set({ speechRate: Number(e.target.value) })} className="mt-3 block h-12 w-full max-w-md cursor-pointer accent-[var(--color-primary)]" />
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button variant="secondary" icon={Volume2} onClick={() => speech.speak(t('settings.testPhrase'), lang, prefs.speechRate)}>{t('settings.testVoice')}</Button>
                    <Button variant="secondary" icon={Volume2} onClick={readPage}>{t('settings.readPage')}</Button>
                  </div>
                </>
              ) : <Notice tone="neutral">{t('settings.noSpeech')}</Notice>}
            </div>
            <Button variant="ghost" icon={RotateCcw} onClick={() => { prefs.reset(); toast(t('settings.resetDone'), 'info'); }}>{t('settings.reset')}</Button>
          </div>
        </Section>

        <Section id="language" icon={Languages} title={t('settings.language')} desc={t('settings.languageDesc')}>
          <LanguagePills />
        </Section>

        <Section id="connection" icon={online ? Wifi : WifiOff} title={t('settings.connection')} desc={t('settings.connectionDesc')}>
          <dl className="mb-5 grid gap-4 sm:grid-cols-3">
            <KeyValue label={t('settings.internet')}><Badge tone={networkOnline ? 'success' : 'warning'}>{networkOnline ? t('shell.online') : t('shell.offline')}</Badge></KeyValue>
            <KeyValue label={t('settings.lastSync')}>{s.lastSyncAt ? `${fmtDateTime(s.lastSyncAt, lang)} (${fmtRelative(s.lastSyncAt, lang)})` : t('settings.never')}</KeyValue>
            <KeyValue label={t('settings.pending')}>{pending.length}</KeyValue>
          </dl>
          <Toggle label={t('settings.workOffline')} desc={t('settings.workOfflineDesc')} checked={s.workOffline} onChange={s.setWorkOffline} />
          <div className="mt-5">
            {pending.length ? (
              <ul className="mb-4 divide-y divide-line rounded-xl border border-line">
                {pending.map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-3 px-4 py-3 text-lg">
                    <span className="flex items-center gap-2"><CloudUpload className="size-5 text-warning" aria-hidden />{t(`settings.queueKinds.${q.kind}`)}</span>
                    <span className="text-base text-ink-2">{fmtDateTime(q.at, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mb-4 text-lg text-ink-2">{t('settings.pendingNone')}</p>}
            <Button icon={CloudUpload} loading={s.syncing} disabled={!online || !s.queue.length} onClick={syncNow}>{t('settings.syncNow')}</Button>
          </div>
        </Section>

        {isSenior && (
          <Section id="safety" icon={ShieldCheck} title={t('settings.safety')}>
            <SafetyFields />
          </Section>
        )}

        {s.roles.includes('senior') && (
          <Section id="privacy" icon={Lock} title={t('settings.privacy')}>
            {!isSenior && <Notice tone="neutral" className="mb-4">{t('settings.privacyReadonly', { name })}</Notice>}
            <p className="mb-4 text-lg">{t('privacy.alwaysShared')}</p>
            <ConsentFields readOnly={!isSenior} />
            <p className="mt-4 text-lg text-ink-2">{t('privacy.volunteersNever')}</p>
          </Section>
        )}

        <Section id="account" icon={UserRound} title={t('settings.account')}>
          <dl className="mb-6 grid gap-4 sm:grid-cols-2">
            <KeyValue label={t('settings.phone')}>
              {s.session?.phone ? <>{s.session.countryCode} {s.session.phone} {!s.session.phoneVerified && <Badge tone="warning">{t('settings.unverified')}</Badge>}</> : t('profile.noPhone')}
            </KeyValue>
            <KeyValue label={t('settings.roles')}>{s.roles.map((r) => t(`roles.${r}`)).join(', ')}</KeyValue>
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" icon={LogOut} onClick={() => { s.signOut(); navigate('/welcome'); }}>{t('settings.signOut')}</Button>
          </div>
          <p className="mt-2 text-base text-ink-2">{t('settings.signOutDesc')}</p>
          <div className="mt-6 rounded-xl border-2 border-error/40 p-5">
            <p className="text-lg font-bold">{t('settings.del')}</p>
            <p className="mb-4 text-lg text-ink-2">{t('settings.delDesc')}</p>
            <Button variant="outline-danger" icon={Trash2}
              onClick={async () => {
                if (!(await confirmAction({ title: t('settings.delTitle'), body: t('settings.delBody'), confirmLabel: t('settings.delConfirm'), danger: true }))) return;
                s.deleteAllData();
                await db.kv.clear();
                toast(t('settings.deleted'), 'info');
                navigate('/welcome');
              }}>
              {t('settings.del')}
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
}
