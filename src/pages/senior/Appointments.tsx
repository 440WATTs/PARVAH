import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarClock, CalendarPlus } from 'lucide-react';
import { Button, EmptyState, PageHeader } from '../../components/ui';
import { AppointmentCard, upcomingAppointments } from '../../components/care/cards';
import { AppointmentDialog } from '../../components/care/forms';
import { useApp } from '../../store/app';
import { useNow } from '../../lib/hooks';

export default function Appointments() {
  const { t } = useTranslation();
  const now = useNow();
  const all = useApp((s) => s.appointments);
  const [adding, setAdding] = useState(false);
  const upcoming = upcomingAppointments(all, now);
  const past = all.filter((a) => !upcoming.includes(a)).sort((a, b) => b.datetime.localeCompare(a.datetime));
  return (
    <div>
      <PageHeader title={t('appt.title')} subtitle={t('appt.subtitle')} icon={CalendarClock}
        action={<Button icon={CalendarPlus} onClick={() => setAdding(true)}>{t('appt.add')}</Button>} />
      {all.length === 0 ? (
        <EmptyState icon={CalendarClock} title={t('appt.empty')} body={t('appt.emptyBody')} action={<Button icon={CalendarPlus} onClick={() => setAdding(true)}>{t('appt.add')}</Button>} />
      ) : (
        <>
          <h2 className="mb-4 text-3xl font-bold">{t('appt.upcoming')}</h2>
          {upcoming.length ? <ul className="grid gap-4">{upcoming.map((a) => <AppointmentCard key={a.id} a={a} />)}</ul> : <p className="text-lg text-ink-2">{t('appt.none')}</p>}
          {past.length > 0 && (
            <>
              <h2 className="mb-4 mt-10 text-3xl font-bold">{t('appt.past')}</h2>
              <ul className="grid gap-4">{past.map((a) => <AppointmentCard key={a.id} a={a} />)}</ul>
            </>
          )}
        </>
      )}
      <AppointmentDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
