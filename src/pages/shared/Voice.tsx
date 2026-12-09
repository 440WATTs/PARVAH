import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HeartPulse, Mic, MicOff, Pause, Phone, Play, Repeat, Send, Siren, Square } from 'lucide-react';
import { Button, btn, Card, cx, Notice, PageHeader, Segmented, TextInput } from '../../components/ui';
import { recognition, speech } from '../../services/speech';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { usePrefs, useUi } from '../../store/prefs';
import { dosesFor } from '../../store/selectors';
import { upcomingAppointments } from '../../components/care/cards';
import { matchIntent } from '../../lib/intents';
import { useLang, useSpeechState } from '../../lib/hooks';
import { fmtDateTime, fmtHHMM } from '../../lib/time';

interface Turn { id: number; who: 'you' | 'parvah'; text: string; call?: { name: string; phone: string }; diary?: boolean }

const RATES = { slow: 0.75, normal: 0.9, fast: 1.15 } as const;

export default function Voice() {
  const { t } = useTranslation();
  const lang = useLang();
  const navigate = useNavigate();
  const rate = usePrefs((s) => s.speechRate);
  const setPrefs = usePrefs((s) => s.set);
  const toast = useUi((s) => s.toast);
  const state = useSpeechState();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [micMsg, setMicMsg] = useState('');
  const stopRef = useRef<() => void>(() => {});
  const endRef = useRef<HTMLDivElement>(null);
  const isSenior = useApp((s) => s.activeRole === 'senior');
  const prompts = t('voice.prompts', { returnObjects: true }) as string[];

  // Block body on purpose: newer Chrome returns a Promise from scrollIntoView, which React would treat as cleanup.
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [turns]);
  useEffect(() => () => { stopRef.current(); speech.stop(); }, []);

  const answer = (q: string) => {
    const s = useApp.getState();
    const now = new Date();
    const intent = matchIntent(q);
    let reply: Omit<Turn, 'id' | 'who'> = { text: t('voice.r.unknown') };
    if (intent.kind === 'medicine') {
      const next = dosesFor(s.medications, s.medLogs, undefined, now).find((d) => ['due', 'upcoming', 'snoozed'].includes(d.status));
      reply = { text: !s.medications.length ? t('voice.r.medsNone') : next ? t('voice.r.medsNext', { name: next.med.name, dosage: next.med.dosage || next.med.strength, time: fmtHHMM(next.time, lang) }) : t('voice.r.medsDone') };
    } else if (intent.kind === 'appointment') {
      const a = upcomingAppointments(s.appointments, now)[0];
      reply = { text: a ? t('voice.r.apptNext', { doctor: a.doctorName, when: fmtDateTime(a.datetime, lang) }) : t('voice.r.apptNone') };
    } else if (intent.kind === 'call') {
      const c = intent.relationship ? s.contacts.find((x) => x.relationship === intent.relationship) : s.contacts.find((x) => x.id === s.safety.primaryContactId);
      reply = c ? { text: t('voice.r.call', { name: c.name }), call: { name: c.name, phone: c.phone } } : { text: t('voice.r.callNone') };
    } else if (intent.kind === 'record_bp') {
      reply = { text: t('voice.r.bp'), diary: true };
    } else if (intent.kind === 'help') {
      reply = { text: t('voice.r.help') };
    } else if (intent.kind === 'checkin' && isSenior) {
      s.checkIn();
      reply = { text: t('voice.r.checkin') };
      toast(t('checkin.toast'));
    }
    setTurns((x) => [...x, { id: Date.now(), who: 'you', text: q }, { id: Date.now() + 1, who: 'parvah', ...reply }]);
    speech.speak(reply.text, lang, rate);
    if (reply.diary && isSenior) setTimeout(() => navigate('/senior/health?add=bp'), 1800);
  };

  const ask = (q: string) => {
    if (!q.trim()) return;
    answer(q.trim());
    setText('');
  };

  const toggleMic = () => {
    if (listening) {
      stopRef.current();
      setListening(false);
      return;
    }
    setMicMsg('');
    speech.stop();
    setListening(true);
    stopRef.current = recognition.listen(lang, (heard) => ask(heard), (err) => {
      setListening(false);
      if (err && err !== 'aborted') setMicMsg(err === 'unsupported' ? t('voice.noMic') : t('voice.micError'));
    });
  };

  const micOk = recognition.supported();
  const rateKey = (['slow', 'normal', 'fast'] as const).reduce((best, k) => (Math.abs(RATES[k] - rate) < Math.abs(RATES[best] - rate) ? k : best), 'normal' as keyof typeof RATES);

  return (
    <div>
      <PageHeader title={t('voice.title')} subtitle={t('voice.subtitle')} icon={Mic} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card className="text-center">
            <button
              type="button"
              onClick={toggleMic}
              disabled={!micOk}
              aria-pressed={listening}
              className={cx('mx-auto flex size-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-full text-white shadow-lg transition-base disabled:cursor-not-allowed disabled:bg-line-strong', listening ? 'animate-pulse-ring bg-error' : 'bg-primary hover:bg-primary-dark')}
            >
              {micOk ? <Mic className="size-16" aria-hidden /> : <MicOff className="size-16" aria-hidden />}
              <span className="sr-only">{listening ? t('voice.listening') : t('voice.tap')}</span>
            </button>
            <p className="mt-4 text-2xl font-bold" aria-live="polite">{micOk ? (listening ? t('voice.listening') : t('voice.tap')) : t('voice.noMic')}</p>
            {micMsg && <p className="mt-2 text-lg font-bold text-warning" role="alert">{micMsg}</p>}
            {micOk && <p className="mt-2 text-base text-ink-2">{t('voice.micNote')}</p>}
            <form className="mx-auto mt-6 flex max-w-xl items-end gap-3 text-left" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
              <div className="min-w-0 flex-1"><TextInput label={t('voice.typeLabel')} value={text} onChange={(e) => setText(e.target.value)} /></div>
              <Button type="submit" icon={Send}>{t('voice.ask')}</Button>
            </form>
          </Card>

          <section aria-labelledby="try-h">
            <h2 id="try-h" className="mb-3 text-2xl font-bold">{t('voice.tryAsking')}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {prompts.map((p) => (
                <li key={p}><button type="button" onClick={() => ask(p)} className="card min-h-16 w-full cursor-pointer px-5 py-4 text-left text-lg font-bold transition-base hover:border-primary">“{p}”</button></li>
              ))}
            </ul>
          </section>

          <Card aria-live="polite">
            {turns.length === 0 ? <p className="text-lg text-ink-2">{t('voice.empty')}</p> : (
              <ul className="space-y-4">
                {turns.map((x) => (
                  <li key={x.id} className={cx('max-w-[85%] rounded-2xl px-5 py-3', x.who === 'you' ? 'ml-auto bg-primary text-white' : 'bg-primary-light')}>
                    <p className="text-sm font-bold uppercase tracking-wide opacity-80">{x.who === 'you' ? t('voice.you') : t('voice.parvah')}</p>
                    <p className="text-xl">{x.text}</p>
                    {x.call && <a href={telHref(x.call.phone)} className={cx(btn('primary', 'md'), 'mt-3')}><Phone className="size-6" aria-hidden />{t('common.callName', { name: x.call.name })}</a>}
                    {x.diary && <Link to="/senior/health?add=bp" className={cx(btn('secondary', 'md'), 'mt-3')}><HeartPulse className="size-6" aria-hidden />{t('voice.openDiary')}</Link>}
                  </li>
                ))}
              </ul>
            )}
            <div ref={endRef} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" icon={Repeat} onClick={() => speech.repeat(rate)}>{t('voice.repeat')}</Button>
              {state === 'paused' ? (
                <Button variant="secondary" icon={Play} onClick={() => speech.resume()}>{t('voice.resume')}</Button>
              ) : (
                <Button variant="secondary" icon={Pause} disabled={state !== 'speaking'} onClick={() => speech.pause()}>{t('voice.pause')}</Button>
              )}
              <Button variant="ghost" icon={Square} className="col-span-2" disabled={state === 'idle'} onClick={() => speech.stop()}>{t('voice.stop')}</Button>
            </div>
            <div className="mt-5">
              <Segmented label={t('voice.speed')} value={rateKey} onChange={(k) => setPrefs({ speechRate: RATES[k] })} options={(['slow', 'normal', 'fast'] as const).map((k) => ({ value: k, label: t(`voice.speeds.${k}`) }))} />
            </div>
            {speech.supported() && !speech.hasVoiceFor(lang) && <Notice tone="neutral" className="mt-4">{t('voice.noVoice')}</Notice>}
          </Card>
          <Card className="border-2 border-error/40">
            <p className="mb-4 flex items-center gap-2 text-lg font-bold"><Siren className="size-6 text-error" aria-hidden />{t('voice.emergencyAlways')}</p>
            <div className="space-y-3">
              <a href={telHref(EMERGENCY_NUMBERS.emergency)} className={btn('danger', 'lg', true)}><Phone className="size-7" aria-hidden />{t('sos.call112')}</a>
              {isSenior && <Link to="/senior" className={btn('outline-danger', 'md', true)}>{t('sos.alertCircle')}</Link>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
