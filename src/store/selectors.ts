import { atTime, dayKey, hhmmToMinutes } from '../lib/time';
import type { AppData } from './app';
import type { ConsentKey, DoseStatus, Incident, Medication, MedicationLog } from '../types';

export const ACTIVE = (i: Incident) => i.status !== 'resolved' && i.status !== 'cancelled';

export const seniorDisplayName = (s: AppData) => s.senior.preferredName || s.senior.fullName.split(' ')[0] || '';

export const hasConsent = (s: AppData, k: ConsentKey) => !!s.consents[k]?.granted;

/** Family/volunteer workspaces only see what has reached them (synced). */
export const sharedOnly = <T extends { sync: 'synced' | 'pending' }>(l: T[]) => l.filter((x) => x.sync === 'synced');

export interface Dose {
  med: Medication;
  time: string;
  status: DoseStatus;
  log?: MedicationLog;
}

export const medActiveOn = (m: Medication, day: string) =>
  m.frequency === 'daily' && (!m.startDate || m.startDate <= day) && (!m.endDate || m.endDate >= day);

export const dosesFor = (meds: Medication[], logs: MedicationLog[], day = dayKey(), now = new Date()): Dose[] => {
  const today = dayKey(now);
  const out: Dose[] = [];
  for (const med of meds) {
    if (!medActiveOn(med, day)) continue;
    for (const time of med.times) {
      const log = logs.find((l) => l.medId === med.id && l.date === day && l.time === time);
      let status: DoseStatus;
      if (log && log.status !== 'snoozed') status = log.status;
      else if (log && log.snoozeUntil && new Date(log.snoozeUntil) > now) status = 'snoozed';
      else if (day < today) status = 'not_confirmed';
      else if (day > today) status = 'upcoming';
      else {
        const due = atTime(day, time).getTime();
        const t = now.getTime();
        if (log?.status === 'snoozed') status = 'due';
        else if (t < due - 30 * 60000) status = 'upcoming';
        else if (t <= due + 120 * 60000) status = 'due';
        else status = 'not_confirmed';
      }
      out.push({ med, time, status, log });
    }
  }
  return out.sort((a, b) => hhmmToMinutes(a.time) - hhmmToMinutes(b.time));
};

export type SeniorStatusKey =
  | 'assistance_requested' | 'incident_in_progress' | 'contact_established' | 'waiting_response'
  | 'checked_in' | 'overdue' | 'not_due' | 'no_recent_sync' | 'never';

/**
 * What the family dashboard says. Never claims "safe now": a check-in only
 * tells us the senior was OK at that moment.
 */
export const seniorStatus = (s: AppData, now = new Date()): { key: SeniorStatusKey; at?: string } => {
  const incidents = sharedOnly(s.incidents).filter(ACTIVE);
  const sos = incidents.find((i) => i.type === 'sos');
  if (sos?.status === 'open') return { key: 'assistance_requested', at: sos.createdAt };
  if (incidents.some((i) => i.status === 'contact_made')) return { key: 'contact_established' };
  if (sos) return { key: 'incident_in_progress', at: sos.createdAt };
  const timerInc = incidents.find((i) => i.type === 'timer_overdue');
  if (timerInc) return { key: 'waiting_response', at: timerInc.createdAt };
  if (incidents.length) return { key: 'incident_in_progress', at: incidents[0].createdAt };

  if (s.lastSyncAt && now.getTime() - new Date(s.lastSyncAt).getTime() > 24 * 3600_000) return { key: 'no_recent_sync', at: s.lastSyncAt };
  const last = sharedOnly(s.checkins)[0];
  if (last && dayKey(last.at) === dayKey(now)) return { key: 'checked_in', at: last.at };
  const due = atTime(dayKey(now), s.safety.checkinTime).getTime() + s.safety.graceMinutes * 60000;
  if (now.getTime() > due) return { key: 'overdue', at: last?.at };
  return { key: last ? 'not_due' : 'never', at: last?.at };
};

export const PROFILE_SECTIONS = [
  { key: 'personal', step: 1 },
  { key: 'health', step: 2 },
  { key: 'medicines', step: 3 },
  { key: 'circle', step: 4 },
  { key: 'doctors', step: 5 },
  { key: 'safety', step: 6 },
  { key: 'privacy', step: 7 },
] as const;

export const profileCompletion = (s: AppData) => {
  const done: Record<string, boolean> = {
    personal: !!(s.senior.fullName && s.senior.village),
    health: s.onboarding.done.includes(2) || s.senior.conditions.length > 0,
    medicines: s.medications.length > 0,
    circle: s.contacts.length > 0,
    doctors: s.doctors.length > 0,
    safety: s.onboarding.done.includes(6),
    privacy: Object.keys(s.consents).length > 0,
  };
  const sections = PROFILE_SECTIONS.map((x) => ({ ...x, done: done[x.key] }));
  const count = sections.filter((x) => x.done).length;
  return { sections, count, total: sections.length, next: sections.find((x) => !x.done) };
};

/** Queued records the user would recognise; activity-log entries ride along with them. */
export const pendingRecords = (s: Pick<AppData, 'queue'>) => s.queue.filter((q) => q.kind !== 'activity');
