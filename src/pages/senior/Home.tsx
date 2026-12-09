import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, AlarmClock, ArrowRight, CalendarClock, ChevronRight, HeartPulse, LifeBuoy, Mic, Pill, Sparkles, Users, Volume2 } from 'lucide-react';
import { Avatar, btn, Card, CardTitle, cx, IconButton, Notice } from '../../components/ui';
import { CheckOnMeCard, EmergencySOSCard, SafetyCheckinCard } from '../../components/care/safety';
import { ActivityList, formatReading, upcomingAppointments } from '../../components/care/cards';
import { useApp } from '../../store/app';
import { dosesFor, profileCompletion, seniorDisplayName } from '../../store/selectors';
import { useLang, useNow, useSpeak } from '../../lib/hooks';
import { addMinutes, dayKey, fmtDate, fmtDateTime, fmtHHMM, fmtTime, fmtWeekday } from '../../lib/time';
import { telHref } from '../../services/emergency';

function Greeting() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const speak = useSpeak();
  const name = useApp(seniorDisplayName);
  const h = now.getHours();
  const greeting = t(h < 12 ? 'home.morning' : h < 17 ? 'home.afternoon' : 'home.evening');
  const title = name ? t('home.greetingName', { greeting, name }) : greeting;
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-lg font-bold text-primary">{fmtWeekday(now, lang)} · {fmtTime(now, lang)}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-2 text-xl text-ink-2">{t('home.tagline')}</p>
      </div>
      <IconButton label={t('shell.readPage')} icon={Volume2} className="size-14 border-2 border-line" onClick={() => speak(`${title}. ${t('home.tagline')}`)} />
    </header>
  );
}

function SectionLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="inline-flex min-h-12 items-center gap-1 rounded-xl px-3 text-lg font-bold text-primary hover:bg-primary-light">
      {children} <ChevronRight className="size-5" aria-hidden />
    </Link>
  );
}

export default function SeniorHome() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const state = useApp();
  const completion = profileCompletion(state);
  const today = dayKey(now);
  const doses = dosesFor(state.medications, state.medLogs, today, now);
  const nextDose = doses.find((d) => d.status === 'due' || d.status === 'upcoming' || d.status === 'snoozed');
  const appts = upcomingAppointments(state.appointments, now);
  const lastReading = [...state.readings].sort((a, b) => b.at.localeCompare(a.at))[0];
  const primary = state.contacts.find((c) => c.id === state.safety.primaryContactId);
  const circle = [...state.contacts].sort((a) => (a.id === primary?.id ? -1 : 1)).slice(0, 3);

  const tomorrow = dayKey(addMinutes(now, 24 * 60));
  const reminder = appts.find((a) => (a.reminder === 'day_before' && dayKey(a.datetime) === tomorrow) || (a.reminder === 'same_day' && dayKey(a.datetime) === today));

  return (
    <div>
      <Greeting />

      {completion.count < completion.total && (
        <Card className="mb-6 flex flex-wrap items-center gap-5 bg-primary-light/60 !py-5">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-primary" aria-hidden><Sparkles className="size-7" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold">{t('home.inviteTitle')}</p>
            <p className="text-lg text-ink-2">{t('home.inviteBody', { count: completion.count, total: completion.total })}</p>
            <div className="mt-3 h-2.5 max-w-sm overflow-hidden rounded-full bg-surface" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${(completion.count / completion.total) * 100}%` }} />
            </div>
          </div>
          <Link to={`/onboarding/${completion.next?.step ?? 1}`} className={btn('primary', 'md')}>{t('home.inviteGo')} <ArrowRight className="size-6" aria-hidden /></Link>
        </Card>
      )}

      {reminder && (
        <Notice tone="info" icon={AlarmClock} className="mb-6"
          title={t('home.reminderAppt', { doctor: reminder.doctorName, when: dayKey(reminder.datetime) === today ? t('home.todayAt', { time: fmtTime(reminder.datetime, lang) }) : t('home.tomorrow') })} />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_1fr]">
        <SafetyCheckinCard />
        <EmergencySOSCard />
      </div>

      <div className="mt-6"><CheckOnMeCard /></div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="meds-h">
          <CardTitle id="meds-h" icon={Pill} action={<SectionLink to="/senior/medicines">{t('home.viewAll')}</SectionLink>}>{t('home.medsTitle')}</CardTitle>
          {doses.length === 0 ? (
            <p className="text-lg text-ink-2">{state.medications.length ? t('meds.noneToday') : t('meds.emptyBody')}</p>
          ) : (
            <>
              {nextDose && <p className="mb-3 rounded-xl bg-primary-light px-4 py-3 text-lg font-bold text-primary-dark">{t('meds.nextDose', { name: nextDose.med.name, time: fmtHHMM(nextDose.time, lang) })}</p>}
              <ul className="divide-y divide-line">
                {doses.slice(0, 4).map((d) => (
                  <li key={d.med.id + d.time} className="flex items-center justify-between gap-3 py-3 text-lg">
                    <span className="min-w-0"><strong>{d.med.name}</strong> <span className="text-ink-2">· {fmtHHMM(d.time, lang)}</span></span>
                    <span className={cx('shrink-0 rounded-full px-3 py-1 text-base font-bold', d.status === 'taken' ? 'bg-success-light text-success' : d.status === 'due' ? 'bg-primary text-white' : 'bg-[#eef2ef] text-ink-2')}>{t(`meds.status.${d.status}`)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link to="/senior/medicines" className={cx(btn('secondary', 'md', true), 'mt-4')}>{t('nav.medicines')}</Link>
        </Card>

        <Card aria-labelledby="appt-h">
          <CardTitle id="appt-h" icon={CalendarClock} action={<SectionLink to="/senior/appointments">{t('home.viewAll')}</SectionLink>}>{t('home.apptTitle')}</CardTitle>
          {appts.length === 0 ? (
            <p className="text-lg text-ink-2">{t('home.apptEmpty')}</p>
          ) : (
            <ul className="space-y-3">
              {appts.slice(0, 2).map((a) => (
                <li key={a.id} className="flex items-center gap-4 rounded-xl border border-line p-4">
                  <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-primary-light py-2 text-primary-dark" aria-hidden>
                    <span className="text-sm font-bold uppercase">{fmtDate(a.datetime, lang, { month: 'short' })}</span>
                    <span className="text-2xl font-bold leading-none">{fmtDate(a.datetime, lang, { day: 'numeric' })}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-bold">{a.doctorName}</p>
                    <p className="text-base text-ink-2">{fmtDateTime(a.datetime, lang)}{a.clinic && ` · ${a.clinic}`}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/senior/appointments" className={cx(btn('secondary', 'md', true), 'mt-4')}>{t('nav.appointments')}</Link>
        </Card>

        <Card aria-labelledby="circle-h">
          <CardTitle id="circle-h" icon={Users} action={<SectionLink to="/senior/circle">{t('home.viewAll')}</SectionLink>}>{t('home.circleTitle')}</CardTitle>
          {circle.length === 0 ? (
            <div>
              <p className="text-lg text-ink-2">{t('home.circleEmpty')}</p>
              <Link to="/senior/circle" className={cx(btn('secondary', 'md'), 'mt-4')}>{t('circle.add')}</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {circle.map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <Avatar name={c.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{c.name}</p>
                    <p className="text-base text-ink-2">{t(`circle.rel.${c.relationship}`)}{c.id === primary?.id && ` · ${t('common.primary')}`}</p>
                  </div>
                  <a href={telHref(c.phone)} className={btn('primary', 'sm')} aria-label={t('common.callName', { name: c.name })}>{t('common.call')}</a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card aria-labelledby="diary-h">
          <CardTitle id="diary-h" icon={HeartPulse} action={<SectionLink to="/senior/health">{t('home.viewAll')}</SectionLink>}>{t('home.diaryTitle')}</CardTitle>
          {lastReading ? (
            <div className="rounded-xl bg-bg p-4">
              <p className="text-base text-ink-2">{t('home.lastReading')} · {t(`health.types.${lastReading.type}`)}</p>
              <p className="text-3xl font-bold">{formatReading(lastReading, lang)}</p>
              <p className="text-base text-ink-2">{fmtDateTime(lastReading.at, lang)}</p>
            </div>
          ) : (
            <p className="text-lg text-ink-2">{t('home.diaryEmpty')}</p>
          )}
          <Link to="/senior/health?add=bp" className={cx(btn('secondary', 'md', true), 'mt-4')}>{t('health.add')}</Link>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Link to="/voice" className="card group flex items-center gap-5 p-6 transition-base hover:border-primary">
          <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-white" aria-hidden><Mic className="size-8" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-2xl font-bold">{t('nav.voice')}</span>
            <span className="block text-lg text-ink-2">{t('home.voiceDesc')}</span>
          </span>
          <ChevronRight className="size-7 text-primary" aria-hidden />
        </Link>
        <Link to="/help" className="card group flex items-center gap-5 p-6 transition-base hover:border-primary">
          <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-info-light text-info" aria-hidden><LifeBuoy className="size-8" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-2xl font-bold">{t('home.helpTitle')}</span>
            <span className="block text-lg text-ink-2">{t('home.helpDesc')}</span>
          </span>
          <ChevronRight className="size-7 text-primary" aria-hidden />
        </Link>
      </div>

      <Card className="mt-6" aria-labelledby="act-h">
        <CardTitle id="act-h" icon={Activity}>{t('home.activity')}</CardTitle>
        <ActivityList items={state.activity} />
      </Card>
    </div>
  );
}
