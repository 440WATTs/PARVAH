import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Ambulance, BellRing, CircleCheck, Clock, Footprints, Phone, Plus, ShieldCheck, Siren, Timer, TriangleAlert, UserPlus, X } from 'lucide-react';
import { Button, btn, Card, CardTitle, cx, Notice, TextInput } from '../ui';
import { confirmAction, Dialog } from '../ui/Dialog';
import { PendingBadge } from './cards';
import { EMERGENCY_NUMBERS, telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import { ACTIVE } from '../../store/selectors';
import { useLang, useNow, useOnline, useSpeak } from '../../lib/hooks';
import { atTime, dayKey, fmtDuration, fmtRelative, fmtTime } from '../../lib/time';

/* ---------------- Daily check-in ---------------- */
export function SafetyCheckinCard() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const speak = useSpeak();
  const last = useApp((s) => s.checkins[0]);
  const safety = useApp((s) => s.safety);
  const checkIn = useApp((s) => s.checkIn);
  const toast = useUi((s) => s.toast);
  const [busy, setBusy] = useState(false);
  const doneToday = last && dayKey(last.at) === dayKey(now);
  const dueAt = atTime(dayKey(now), safety.checkinTime);
  const overdue = !doneToday && now.getTime() > dueAt.getTime() + safety.graceMinutes * 60000;

  const press = () => {
    if (busy) return;
    setBusy(true);
    const r = checkIn();
    if (r === 'duplicate') toast(t('checkin.duplicate'), 'info');
    else {
      toast(t('checkin.toast'));
      if (safety.voiceAssist) speak(t('checkin.toast'));
    }
    setTimeout(() => setBusy(false), 800);
  };

  return (
    <Card aria-labelledby="checkin-title" className={cx('relative overflow-hidden', doneToday ? 'border-success border-2' : 'border-primary border-2')}>
      <CardTitle id="checkin-title" icon={ShieldCheck}>{t('checkin.title')}</CardTitle>
      {doneToday ? (
        <div className="animate-fade-up" aria-live="polite">
          <div className="flex items-center gap-4 rounded-2xl bg-success-light p-5">
            <CircleCheck className="size-14 shrink-0 text-success" aria-hidden />
            <div>
              <p className="text-3xl font-bold text-success">{t('checkin.done')}</p>
              <p className="text-xl font-bold">{t('checkin.doneAt', { time: fmtTime(last.at, lang) })}</p>
              <p className="mt-1 text-lg text-ink-2">{last.sync === 'pending' ? t('checkin.donePending') : t('checkin.doneShared')}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <PendingBadge sync={last.sync} />
            <Button variant="secondary" size="sm" onClick={press} disabled={busy}>{t('checkin.again')}</Button>
          </div>
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={press}
            disabled={busy}
            className={cx(btn('primary', 'xl', true), 'min-h-32 rounded-2xl text-3xl shadow-md sm:min-h-36 sm:text-4xl', overdue && 'animate-pulse-ring')}
          >
            <ShieldCheck className="size-10 sm:size-12" aria-hidden />
            {t('checkin.button')}
          </button>
          <p className="mt-4 text-center text-xl">{t('checkin.hint')}</p>
          <p className={cx('mt-3 flex items-center justify-center gap-2 text-center text-lg', overdue ? 'font-bold text-warning' : 'text-ink-2')}>
            {overdue ? <TriangleAlert className="size-5" aria-hidden /> : <Clock className="size-5" aria-hidden />}
            {overdue ? t('checkin.overdue') : t('checkin.dueBy', { time: fmtTime(dueAt, lang) })}
          </p>
          {last && <p className="mt-1 text-center text-base text-ink-2">{t('checkin.last', { time: fmtRelative(last.at, lang, now) })}</p>}
        </div>
      )}
    </Card>
  );
}

/* ---------------- Emergency ---------------- */
export function EmergencySOSCard() {
  const { t } = useTranslation();
  const lang = useLang();
  const online = useOnline();
  const contacts = useApp((s) => s.contacts);
  const safety = useApp((s) => s.safety);
  const incidents = useApp((s) => s.incidents);
  const raiseSOS = useApp((s) => s.raiseSOS);
  const cancelBySenior = useApp((s) => s.cancelBySenior);
  const toast = useUi((s) => s.toast);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<'choose' | 'countdown' | 'sent'>('choose');
  const [count, setCount] = useState(5);
  const primary = contacts.find((c) => c.id === safety.primaryContactId);
  const active = incidents.find((i) => i.type === 'sos' && ACTIVE(i));

  useEffect(() => {
    if (phase !== 'countdown') return;
    if (count <= 0) {
      raiseSOS();
      setPhase('sent');
      return;
    }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, count, raiseSOS]);

  const close = () => {
    setOpen(false);
    setPhase('choose');
    setCount(5);
  };

  const callPrimary = primary && (
    <a href={telHref(primary.phone)} className={btn('secondary', 'lg', true)}>
      <Phone className="size-7" aria-hidden /> {t('common.callName', { name: primary.name.split(' ')[0] })}
    </a>
  );
  const call112 = (
    <a href={telHref(EMERGENCY_NUMBERS.emergency)} className={btn('danger', 'lg', true)}>
      <Phone className="size-7" aria-hidden /> {t('sos.call112')}
    </a>
  );
  const firstPrimary = safety.emergencyCall === 'primary' && primary;

  return (
    <Card aria-labelledby="sos-title" className="border-2 border-error/40">
      <CardTitle id="sos-title" icon={Siren} tone="error">{t('sos.title')}</CardTitle>

      {active ? (
        <div className="space-y-4" aria-live="polite">
          <Notice tone="error" icon={BellRing} title={t('sos.activeTitle')}>
            <p className="text-lg text-ink">
              {t(`sos.st.${active.status as 'open'}`, { name: active.responsible || t('common.familyMember') })}
            </p>
            <p>{t('sos.activeSince', { time: fmtRelative(active.createdAt, lang) })}</p>
            {active.sync === 'pending' && <p className="mt-1 font-bold text-warning">{t('sos.sentPending')}</p>}
          </Notice>
          <div className="grid gap-3 sm:grid-cols-2">
            {call112}
            <Button variant="secondary" size="lg" icon={X}
              onClick={async () => {
                if (await confirmAction({ title: t('sos.cancelConfirmTitle'), body: t('sos.cancelConfirmBody'), confirmLabel: t('sos.cancelActive') })) {
                  cancelBySenior(active.id);
                  toast(t('sos.cancelled'), 'info');
                }
              }}>
              {t('sos.cancelActive')}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <Button variant="danger" size="xl" full icon={Siren} className="min-h-28 rounded-2xl" onClick={() => setOpen(true)}>{t('sos.button')}</Button>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {firstPrimary ? <>{callPrimary}{call112}</> : <>{call112}{callPrimary}</>}
          </div>
          <p className="mt-4 text-lg text-ink-2">
            {primary ? <><strong className="text-ink">{t('sos.primaryLabel')}:</strong> {primary.name} · {primary.phone}</> : (
              <>
                {t('sos.noPrimary')} · <Link to="/senior/circle" className="font-bold text-primary underline underline-offset-4">{t('sos.addPrimary')}</Link>
              </>
            )}
          </p>
        </>
      )}

      <Dialog open={open} onClose={close} title={t('sos.dialogTitle')} tone="error">
        {phase === 'choose' && (
          <div className="space-y-3">
            {call112}
            <p className="-mt-1 text-center text-base text-ink-2">{t('sos.call112Desc')}</p>
            <a href={telHref(EMERGENCY_NUMBERS.ambulance)} className={btn('outline-danger', 'lg', true)}><Ambulance className="size-7" aria-hidden />{t('sos.call108')}</a>
            {callPrimary}
            <div className="border-t border-line pt-3">
              <Button variant="primary" size="lg" full icon={BellRing} onClick={() => setPhase('countdown')}>{t('sos.alertCircle')}</Button>
              <p className="mt-2 text-center text-base text-ink-2">{t('sos.alertCircleDesc')}</p>
            </div>
            {!primary && (
              <Link to="/senior/circle" onClick={close} className={btn('ghost', 'md', true)}><UserPlus className="size-6" aria-hidden />{t('sos.addPrimary')}</Link>
            )}
          </div>
        )}
        {phase === 'countdown' && (
          <div className="text-center" aria-live="assertive">
            <p className="text-2xl font-bold">{t('sos.countdownTitle')}</p>
            <p className="my-6 text-7xl font-bold text-error tabular-nums" aria-hidden>{count}</p>
            <p className="text-xl">{t('sos.countdown', { s: count })}</p>
            <div className="mt-6 grid gap-3">
              <Button variant="secondary" size="lg" full icon={X} onClick={close}>{t('sos.cancelAlert')}</Button>
              <Button variant="danger" full onClick={() => setCount(0)}>{t('sos.sendNow')}</Button>
            </div>
          </div>
        )}
        {phase === 'sent' && (
          <div className="space-y-4" aria-live="assertive">
            <Notice tone={online ? 'success' : 'warning'} icon={online ? CircleCheck : TriangleAlert} title={online ? t('sos.sentTitle') : undefined}>
              {online ? t('sos.sentBody') : t('sos.sentPending')}
            </Notice>
            <Notice tone="neutral">{t('sos.externalNote')}</Notice>
            {call112}
            {callPrimary}
            <Button variant="ghost" full onClick={close}>{t('common.close')}</Button>
          </div>
        )}
      </Dialog>
    </Card>
  );
}

/* ---------------- Check on me ---------------- */
export function CheckOnMeCard() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow(1000);
  const timer = useApp((s) => s.timer);
  const start = useApp((s) => s.startTimer);
  const extend = useApp((s) => s.extendTimer);
  const end = useApp((s) => s.endTimer);
  const toast = useUi((s) => s.toast);
  const [custom, setCustom] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [err, setErr] = useState('');

  const begin = (m: number) => {
    if (!(m >= 5 && m <= 720)) return setErr(t('timer.customError'));
    setErr('');
    start(m);
    toast(t('timer.startedToast'));
    setShowCustom(false);
  };

  if (timer) {
    const left = new Date(timer.dueAt).getTime() - now.getTime();
    const over = left <= 0;
    return (
      <Card aria-labelledby="timer-title" className={cx('border-2', over ? 'border-warning' : 'border-info/40')}>
        <CardTitle id="timer-title" icon={Footprints} tone={over ? 'warning' : 'info'}>{t('timer.title')}</CardTitle>
        {over ? (
          <Notice tone="warning" icon={TriangleAlert} title={t('timer.overdueTitle')}>{t('timer.overdueBody')}</Notice>
        ) : (
          <div className="text-center">
            <p className="text-lg text-ink-2">{t('timer.remaining')}</p>
            <p className="text-6xl font-bold tabular-nums text-info" role="timer" aria-live="off">{fmtDuration(left, lang)}</p>
            <p className="mt-2 text-lg">{t('timer.expectedBack', { time: fmtTime(timer.dueAt, lang) })}</p>
          </div>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Button size="lg" icon={CircleCheck} onClick={() => { end(); toast(t('timer.backToast')); }}>{t('timer.back')}</Button>
          <Button variant="secondary" size="lg" icon={Plus} onClick={() => extend(15)}>{t('timer.extend')}</Button>
        </div>
      </Card>
    );
  }

  return (
    <Card aria-labelledby="timer-title">
      <CardTitle id="timer-title" icon={Footprints} tone="info">{t('timer.title')}</CardTitle>
      <p className="-mt-2 mb-5 text-lg text-ink-2">{t('timer.desc')}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[30, t('timer.m30')], [60, t('timer.h1')], [120, t('timer.h2')]].map(([m, l]) => (
          <Button key={m} variant="secondary" icon={Timer} onClick={() => begin(Number(m))}>{l}</Button>
        ))}
        <Button variant={showCustom ? 'soft' : 'ghost'} onClick={() => setShowCustom((x) => !x)} aria-expanded={showCustom}>{t('timer.custom')}</Button>
      </div>
      {showCustom && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="w-40"><TextInput type="number" inputMode="numeric" min={5} max={720} label={t('timer.customLabel')} value={custom} onChange={(e) => setCustom(e.target.value)} error={err} /></div>
          <Button onClick={() => begin(Number(custom))}>{t('timer.start')}</Button>
        </div>
      )}
    </Card>
  );
}
