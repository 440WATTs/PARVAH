import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarClock, HeartPulse, Lock, Pill, Stethoscope, TriangleAlert } from 'lucide-react';
import { Badge, Card, CardTitle, Notice, PageHeader, Segmented } from '../../components/ui';
import { AppointmentCard, DoctorCard, MedicationCard, upcomingAppointments } from '../../components/care/cards';
import { DoseHistory } from '../senior/Medicines';
import { filterReadings, ReadingChart, ReadingList } from '../senior/HealthDiary';
import { useApp } from '../../store/app';
import { hasConsent, sharedOnly } from '../../store/selectors';
import { useNow, useSeniorName } from '../../lib/hooks';
import type { ReadingType } from '../../types';

function NotShared() {
  const { t } = useTranslation();
  const name = useSeniorName();
  return <Notice tone="neutral" icon={Lock}>{t('family.notShared', { name })}</Notice>;
}

export default function FamilyHealth() {
  const { t } = useTranslation();
  const now = useNow();
  const name = useSeniorName();
  const s = useApp();
  const [type, setType] = useState<ReadingType>('bp');
  const showHealth = hasConsent(s, 'familyHealth');
  const showMeds = hasConsent(s, 'familyMeds');
  const showReadings = hasConsent(s, 'familyReadings');
  const readings = filterReadings(sharedOnly(s.readings), type, '90');
  const conditions = [...s.senior.conditions.map((c) => t(`healthInfo.c.${c}`)), ...s.senior.customConditions];
  return (
    <div>
      <PageHeader title={t('family.healthTitle')} subtitle={t('family.healthSub', { name })} icon={HeartPulse} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="cond-h">
          <CardTitle id="cond-h" icon={TriangleAlert} tone="warning">{t('family.conditions')}</CardTitle>
          {showHealth ? (
            <>
              <div className="flex flex-wrap gap-2">{conditions.length ? conditions.map((c) => <Badge key={c} tone="primary">{c}</Badge>) : <p className="text-lg text-ink-2">{t('common.notSet')}</p>}</div>
              <dl className="mt-5 space-y-3">
                <div><dt className="font-bold">{t('family.allergies')}</dt><dd className="text-lg text-ink-2">{s.senior.allergies || t('common.notSet')}</dd></div>
                {s.senior.mobilityNeeds && <div><dt className="font-bold">{t('healthInfo.mobilityNeeds')}</dt><dd className="text-lg text-ink-2">{s.senior.mobilityNeeds}</dd></div>}
                {s.senior.emergencyInstructions && <div><dt className="font-bold">{t('healthInfo.emergencyInstructions')}</dt><dd className="text-lg text-ink-2">{s.senior.emergencyInstructions}</dd></div>}
                {s.senior.bloodGroup && <div><dt className="font-bold">{t('healthInfo.bloodGroup')}</dt><dd className="text-lg text-ink-2">{s.senior.bloodGroup}</dd></div>}
              </dl>
            </>
          ) : <NotShared />}
        </Card>
        <Card aria-labelledby="fappt-h">
          <CardTitle id="fappt-h" icon={CalendarClock}>{t('home.apptTitle')}</CardTitle>
          {showHealth ? (
            (() => {
              const up = upcomingAppointments(sharedOnly(s.appointments), now);
              return up.length ? <ul className="space-y-4">{up.slice(0, 3).map((a) => <AppointmentCard key={a.id} a={a} readOnly />)}</ul> : <p className="text-lg text-ink-2">{t('appt.none')}</p>;
            })()
          ) : <NotShared />}
        </Card>
      </div>

      <Card className="mt-6" aria-labelledby="fmeds-h">
        <CardTitle id="fmeds-h" icon={Pill}>{t('meds.title')}</CardTitle>
        {showMeds ? (
          s.medications.length ? (
            <>
              <ul className="grid gap-4 lg:grid-cols-2">{s.medications.map((m) => <MedicationCard key={m.id} med={m} readOnly />)}</ul>
              <h3 className="mb-3 mt-6 text-xl font-bold">{t('meds.history')}</h3>
              <DoseHistory shared />
              <p className="mt-4 text-base text-ink-2">{t('family.selfReported', { name })} · {t('meds.notConfirmedHint')}</p>
            </>
          ) : <p className="text-lg text-ink-2">{t('meds.empty')}</p>
        ) : <NotShared />}
      </Card>

      <Card className="mt-6" aria-labelledby="fread-h">
        <CardTitle id="fread-h" icon={HeartPulse}>{t('family.readingsCount')}</CardTitle>
        {showReadings ? (
          <>
            <div className="mb-5 max-w-xl"><Segmented label={t('health.type')} value={type} onChange={setType} options={(['bp', 'sugar', 'weight'] as const).map((x) => ({ value: x, label: t(`health.types.${x}`) }))} /></div>
            {readings.length ? <><ReadingChart readings={readings} type={type} /><ReadingList readings={readings.slice(0, 8)} /></> : <p className="text-lg text-ink-2">{t('health.noneInRange')}</p>}
            <p className="mt-4 text-base text-ink-2">{t('health.notDiagnosis')}</p>
          </>
        ) : <NotShared />}
      </Card>

      <Card className="mt-6" aria-labelledby="fdoc-h">
        <CardTitle id="fdoc-h" icon={Stethoscope} tone="info">{t('family.doctors', { name })}</CardTitle>
        {showHealth ? (s.doctors.length ? <ul className="grid gap-4 lg:grid-cols-2">{s.doctors.map((d) => <DoctorCard key={d.id} d={d} readOnly />)}</ul> : <p className="text-lg text-ink-2">{t('doctors.empty')}</p>) : <NotShared />}
      </Card>
    </div>
  );
}
