import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { indexedDbStorage } from '../services/db';
import { syncService } from '../services/sync';
import { ROSTER } from '../data/volunteers';
import { addMinutes, dayKey, uid } from '../lib/time';
import { useUi } from './prefs';
import type {
  ActivityItem, ActivityKind, AppNotification, Appointment, CaregiverProfile, Checkin, CheckOnMeTimer, ChecklistKey,
  ConsentKey, ConsentRecord, Doctor, DoseLogStatus, HealthReading, Incident, IncidentEvent, IncidentType, Medication,
  MedicationLog, OnboardingState, QueueItem, ResolutionReason, Role, SafetySettings, SeniorProfile, Session, SyncState,
  TrustedContact, VisitPriority, VisitRecord, Volunteer,
} from '../types';

const now = () => new Date().toISOString();
const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export const EMPTY_SENIOR: SeniorProfile = {
  fullName: '', preferredName: '', language: 'en', village: '', ward: '', address: '', conditions: [], customConditions: [],
  allergies: '', medicalNotes: '', mobilityNeeds: '', emergencyInstructions: '', bloodGroup: '', gender: '',
};

const DEFAULT_SAFETY: SafetySettings = {
  checkinTime: '09:00', reminder: 'voice', graceMinutes: 60, primaryContactId: '', backupContactId: '',
  emergencyCall: '112', voiceAssist: true,
};

export interface AppData {
  session: Session | null;
  roles: Role[];
  activeRole: Role | null;
  senior: SeniorProfile;
  onboarding: OnboardingState;
  contacts: TrustedContact[];
  doctors: Doctor[];
  medications: Medication[];
  medLogs: MedicationLog[];
  appointments: Appointment[];
  readings: HealthReading[];
  checkins: Checkin[];
  timer: CheckOnMeTimer | null;
  incidents: Incident[];
  visits: VisitRecord[];
  volunteers: Volunteer[];
  myVolunteerId: string | null;
  family: CaregiverProfile | null;
  safety: SafetySettings;
  consents: Partial<Record<ConsentKey, ConsentRecord>>;
  notifications: AppNotification[];
  activity: ActivityItem[];
  workOffline: boolean;
  lastSyncAt: string | null;
  queue: QueueItem[];
  syncing: boolean;
}

const initialData = (): AppData => ({
  session: null, roles: [], activeRole: null, senior: { ...EMPTY_SENIOR },
  onboarding: { done: [], skipped: [], finished: false, lastStep: 1 },
  contacts: [], doctors: [], medications: [], medLogs: [], appointments: [], readings: [], checkins: [], timer: null,
  incidents: [], visits: [], volunteers: ROSTER.map((v) => ({ ...v })), myVolunteerId: null, family: null,
  safety: { ...DEFAULT_SAFETY }, consents: {}, notifications: [], activity: [], workOffline: false, lastSyncAt: null,
  queue: [], syncing: false,
});

type Notify = Omit<AppNotification, 'id' | 'read'>;
export type CheckinResult = 'ok' | 'duplicate';

export interface AppActions {
  /* session & roles */
  startSession: (countryCode: string, phone?: string) => void;
  signOut: () => void;
  addRole: (r: Role) => void;
  setActiveRole: (r: Role) => void;
  deleteAllData: () => void;
  /* profile */
  updateSenior: (p: Partial<SeniorProfile>) => void;
  markStep: (step: number, how: 'done' | 'skipped') => void;
  setLastStep: (step: number) => void;
  finishOnboarding: () => void;
  updateSafety: (p: Partial<SafetySettings>) => void;
  setConsent: (key: ConsentKey, granted: boolean) => void;
  saveFamily: (p: CaregiverProfile) => void;
  saveMyVolunteer: (p: Omit<Volunteer, 'id' | 'verified' | 'isMe'>) => void;
  setVolunteerAvailable: (available: boolean) => void;
  /* care records */
  upsertContact: (c: TrustedContact) => void;
  removeContact: (id: string) => void;
  setContactPriority: (id: string, p: TrustedContact['priority']) => void;
  upsertDoctor: (d: Doctor) => void;
  removeDoctor: (id: string) => void;
  upsertMedication: (m: Medication) => void;
  removeMedication: (id: string) => void;
  logDose: (medId: string, date: string, time: string, status: DoseLogStatus, opts?: { reason?: string; snoozeMinutes?: number }) => void;
  upsertAppointment: (a: Omit<Appointment, 'sync'> & { sync?: SyncState }) => void;
  setAppointmentStatus: (id: string, status: Appointment['status']) => void;
  upsertReading: (r: Omit<HealthReading, 'sync'> & { sync?: SyncState }) => void;
  removeReading: (id: string) => void;
  /* safety */
  checkIn: (source?: Checkin['source']) => CheckinResult;
  startTimer: (minutes: number) => void;
  extendTimer: (minutes: number) => void;
  endTimer: () => void;
  tick: () => void;
  raiseSOS: () => Incident;
  cancelBySenior: (id: string) => void;
  /* family */
  startWelfareCheck: () => Incident;
  acknowledge: (id: string) => void;
  markContact: (id: string) => void;
  logCallSenior: (id: string) => void;
  escalate: (id: string, number: string) => void;
  addNote: (id: string, note: string) => void;
  resolve: (id: string, reason: ResolutionReason, note: string) => void;
  assignVolunteer: (incidentId: string, volunteerId: string, priority: VisitPriority, reason: string) => void;
  /* volunteer */
  acceptVisit: (id: string) => void;
  declineVisit: (id: string) => void;
  markArrived: (id: string) => void;
  setChecklist: (id: string, key: ChecklistKey, value: boolean) => void;
  updateVisit: (id: string, p: Partial<Pick<VisitRecord, 'outcome' | 'moreHelp' | 'notes' | 'followUp'>>) => void;
  completeVisit: (id: string) => void;
  /* notifications & sync */
  markNotificationsRead: (audience: Role) => void;
  setWorkOffline: (v: boolean) => void;
  flushQueue: () => Promise<number>;
}

export type AppState = AppData & AppActions;

export const isOnline = () => useUi.getState().networkOnline && !useApp.getState().workOffline;

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      /** Records made on the senior's device are shared immediately when online, or queued. */
      const share = (kind: QueueItem['kind'], refId: string, notify: Notify[] = []): SyncState => {
        if (isOnline()) {
          set((s) => ({
            lastSyncAt: now(),
            notifications: [...notify.map((n) => ({ ...n, id: uid(), read: false })), ...s.notifications].slice(0, 100),
          }));
          return 'synced';
        }
        set((s) => ({ queue: [...s.queue, { id: uid(), kind, refId, at: now(), notify }] }));
        return 'pending';
      };
      const notify = (n: Notify) =>
        set((s) => ({ notifications: [{ ...n, id: uid(), read: false }, ...s.notifications].slice(0, 100) }));
      const activity = (kind: ActivityKind, params: Record<string, string> = {}) => {
        const id = uid();
        const sync = share('activity', id);
        set((s) => ({ activity: [{ id, at: now(), kind, params, sync }, ...s.activity].slice(0, 300) }));
      };
      const seniorName = () => get().senior.preferredName || get().senior.fullName;
      const familyName = () => get().family?.name || '';
      const event = (kind: IncidentEvent['kind'], actorRole: IncidentEvent['actorRole'], extra: Partial<IncidentEvent> = {}): IncidentEvent => ({
        id: uid(), at: now(), kind, actorRole, ...extra,
      });
      const patchIncident = (id: string, fn: (i: Incident) => Incident) =>
        set((s) => ({ incidents: s.incidents.map((i) => (i.id === id ? fn(i) : i)) }));
      const patchVisit = (id: string, fn: (v: VisitRecord) => VisitRecord) =>
        set((s) => ({ visits: s.visits.map((v) => (v.id === id ? fn(v) : v)) }));
      const volunteerName = (id: string) => get().volunteers.find((v) => v.id === id)?.name ?? '';
      const createIncident = (type: IncidentType, createdBy: Incident['createdBy'], extraEvents: IncidentEvent[] = [], notifyFamily?: Notify): Incident => {
        const id = uid();
        const fromSenior = createdBy !== 'family';
        const sync = fromSenior ? share('incident', id, notifyFamily ? [notifyFamily] : []) : 'synced';
        const inc: Incident = {
          id, type, status: 'open', createdAt: now(), createdBy, escalated: false, sync,
          events: [event('created', createdBy, { actorName: createdBy === 'family' ? familyName() : seniorName() }), ...extraEvents],
        };
        set((s) => ({ incidents: [inc, ...s.incidents] }));
        return inc;
      };

      return {
        ...initialData(),

        startSession: (countryCode, phone) =>
          set({ session: { userId: uid(), countryCode, phone, phoneVerified: false, startedAt: now() } }),
        signOut: () => set({ session: null, activeRole: null }),
        addRole: (r) => set((s) => ({ roles: s.roles.includes(r) ? s.roles : [...s.roles, r], activeRole: r })),
        setActiveRole: (r) => set({ activeRole: r }),
        deleteAllData: () => set({ ...initialData() }),

        updateSenior: (p) => set((s) => ({ senior: { ...s.senior, ...p } })),
        markStep: (step, how) =>
          set((s) => ({
            onboarding: {
              ...s.onboarding,
              done: how === 'done' ? [...new Set([...s.onboarding.done, step])] : s.onboarding.done.filter((x) => x !== step),
              skipped: how === 'skipped' ? [...new Set([...s.onboarding.skipped, step])] : s.onboarding.skipped.filter((x) => x !== step),
            },
          })),
        setLastStep: (step) => set((s) => ({ onboarding: { ...s.onboarding, lastStep: step } })),
        finishOnboarding: () => set((s) => ({ onboarding: { ...s.onboarding, finished: true } })),
        updateSafety: (p) => set((s) => ({ safety: { ...s.safety, ...p } })),
        setConsent: (key, granted) => set((s) => ({ consents: { ...s.consents, [key]: { key, granted, at: now() } } })),
        saveFamily: (p) => set({ family: p }),
        saveMyVolunteer: (p) =>
          set((s) => {
            const id = s.myVolunteerId ?? uid();
            const me: Volunteer = { ...p, id, verified: false, isMe: true };
            return { myVolunteerId: id, volunteers: upsert(s.volunteers, me) };
          }),
        setVolunteerAvailable: (available) =>
          set((s) => ({ volunteers: s.volunteers.map((v) => (v.id === s.myVolunteerId ? { ...v, available } : v)) })),

        upsertContact: (c) =>
          set((s) => {
            let contacts = upsert(s.contacts, c);
            // Only one primary and one backup: a new designation demotes the previous holder.
            if (c.priority !== 'other') contacts = contacts.map((x) => (x.id !== c.id && x.priority === c.priority ? { ...x, priority: 'other' } : x));
            const safety = { ...s.safety };
            if (c.priority === 'primary') safety.primaryContactId = c.id;
            if (c.priority === 'backup') safety.backupContactId = c.id;
            if (c.priority !== 'primary' && safety.primaryContactId === c.id) safety.primaryContactId = '';
            if (c.priority !== 'backup' && safety.backupContactId === c.id) safety.backupContactId = '';
            if (!safety.primaryContactId && contacts.length === 1 && c.priority === 'other') {
              contacts = [{ ...contacts[0], priority: 'primary' }];
              safety.primaryContactId = contacts[0].id;
            }
            return { contacts, safety };
          }),
        removeContact: (id) =>
          set((s) => ({
            contacts: s.contacts.filter((c) => c.id !== id),
            safety: {
              ...s.safety,
              primaryContactId: s.safety.primaryContactId === id ? '' : s.safety.primaryContactId,
              backupContactId: s.safety.backupContactId === id ? '' : s.safety.backupContactId,
            },
          })),
        setContactPriority: (id, priority) => {
          const c = get().contacts.find((x) => x.id === id);
          if (c) get().upsertContact({ ...c, priority });
        },
        upsertDoctor: (d) => set((s) => ({ doctors: upsert(s.doctors, d) })),
        removeDoctor: (id) => set((s) => ({ doctors: s.doctors.filter((d) => d.id !== id) })),
        upsertMedication: (m) => {
          const isNew = !get().medications.some((x) => x.id === m.id);
          set((s) => ({ medications: upsert(s.medications, m) }));
          if (isNew) activity('medicine_added', { name: m.name });
        },
        removeMedication: (id) =>
          set((s) => ({ medications: s.medications.filter((m) => m.id !== id), medLogs: s.medLogs.filter((l) => l.medId !== id) })),
        logDose: (medId, date, time, status, opts = {}) => {
          const id = uid();
          const sync = share('dose', id);
          const log: MedicationLog = {
            id, medId, date, time, status, at: now(), sync, reason: opts.reason,
            snoozeUntil: status === 'snoozed' ? addMinutes(new Date(), opts.snoozeMinutes ?? 15).toISOString() : undefined,
          };
          set((s) => ({
            medLogs: [...s.medLogs.filter((l) => !(l.medId === medId && l.date === date && l.time === time)), log],
          }));
          const med = get().medications.find((m) => m.id === medId);
          if (status !== 'snoozed') activity(status === 'taken' ? 'dose_taken' : 'dose_skipped', { name: med?.name ?? '' });
        },
        upsertAppointment: (a) => {
          const existing = get().appointments.find((x) => x.id === a.id);
          const sync = existing ? existing.sync : share('appointment', a.id);
          set((s) => ({ appointments: upsert(s.appointments, { ...a, sync }) }));
          if (!existing) activity('appointment_added', { doctor: a.doctorName });
        },
        setAppointmentStatus: (id, status) => {
          set((s) => ({ appointments: s.appointments.map((a) => (a.id === id ? { ...a, status } : a)) }));
          if (status === 'completed') activity('appointment_completed', { doctor: get().appointments.find((a) => a.id === id)?.doctorName ?? '' });
        },
        upsertReading: (r) => {
          const existing = get().readings.find((x) => x.id === r.id);
          const sync = existing ? existing.sync : share('reading', r.id);
          set((s) => ({ readings: upsert(s.readings, { ...r, sync }) }));
          if (!existing) activity('reading_added', { type: r.type });
        },
        removeReading: (id) => set((s) => ({ readings: s.readings.filter((r) => r.id !== id) })),

        checkIn: (source = 'button') => {
          const last = get().checkins[0];
          if (last && Date.now() - new Date(last.at).getTime() < 60_000) return 'duplicate';
          const id = uid();
          const sync = share('checkin', id, [{ audience: 'family', kind: 'checked_in', at: now(), params: { name: seniorName() } }]);
          set((s) => ({ checkins: [{ id, at: now(), source, sync }, ...s.checkins].slice(0, 400) }));
          activity(source === 'timer_return' ? 'timer_return' : 'checkin');
          return 'ok';
        },
        startTimer: (minutes) => {
          const start = new Date();
          set({ timer: { id: uid(), startedAt: start.toISOString(), dueAt: addMinutes(start, minutes).toISOString(), minutes, overdueRaised: false } });
          activity('timer_started', { minutes: String(minutes) });
        },
        extendTimer: (minutes) =>
          set((s) => (s.timer ? { timer: { ...s.timer, dueAt: addMinutes(new Date(Math.max(Date.now(), new Date(s.timer.dueAt).getTime())), minutes).toISOString(), minutes: s.timer.minutes + minutes } } : {})),
        endTimer: () => {
          const timerIncidents = get().incidents.filter((i) => i.type === 'timer_overdue' && !['resolved', 'cancelled'].includes(i.status));
          set({ timer: null });
          // Recording the return is itself a check-in, even if one happened a minute ago.
          const id = uid();
          const sync = share('checkin', id, [{ audience: 'family', kind: 'checked_in', at: now(), params: { name: seniorName() } }]);
          set((s) => ({ checkins: [{ id, at: now(), source: 'timer_return', sync }, ...s.checkins] }));
          activity('timer_return');
          timerIncidents.forEach((i) =>
            patchIncident(i.id, (x) => ({
              ...x, status: 'resolved', resolution: { reason: 'senior_safe', note: '', at: now() },
              events: [...x.events, event('senior_returned', 'senior', { actorName: seniorName() })],
            })),
          );
        },
        tick: () => {
          const t = get().timer;
          if (t && !t.overdueRaised && Date.now() > new Date(t.dueAt).getTime()) {
            set({ timer: { ...t, overdueRaised: true } });
            createIncident('timer_overdue', 'system', [], { audience: 'family', kind: 'timer_overdue', at: now(), params: { name: seniorName() } });
          }
        },
        raiseSOS: () => {
          const active = get().incidents.find((i) => i.type === 'sos' && !['resolved', 'cancelled'].includes(i.status));
          if (active) return active;
          const inc = createIncident('sos', 'senior', [event('circle_alerted', 'system')], {
            audience: 'family', kind: 'help_requested', at: now(), params: { name: seniorName() },
          });
          activity('help_requested');
          return inc;
        },
        cancelBySenior: (id) => {
          patchIncident(id, (x) => ({
            ...x, status: 'cancelled', resolution: { reason: 'false_alarm', note: '', at: now() },
            events: [...x.events, event('cancelled_by_senior', 'senior', { actorName: seniorName() })],
          }));
          activity('help_cancelled');
          if (isOnline()) notify({ audience: 'family', kind: 'help_cancelled', at: now(), params: { name: seniorName() } });
        },

        startWelfareCheck: () => {
          const inc = createIncident('missed_checkin', 'family');
          return inc;
        },
        acknowledge: (id) => {
          patchIncident(id, (x) => ({
            ...x, status: x.status === 'open' ? 'acknowledged' : x.status, responsible: familyName() || x.responsible,
            events: [...x.events, event('acknowledged', 'family', { actorName: familyName() })],
          }));
          notify({ audience: 'senior', kind: 'incident_ack', at: now(), params: { name: familyName() } });
        },
        markContact: (id) =>
          patchIncident(id, (x) => ({
            ...x, status: 'contact_made', responsible: x.responsible || familyName(),
            events: [...x.events, event('contact_made', 'family', { actorName: familyName() })],
          })),
        logCallSenior: (id) => patchIncident(id, (x) => ({ ...x, events: [...x.events, event('called_senior', 'family', { actorName: familyName() })] })),
        escalate: (id, number) =>
          patchIncident(id, (x) => ({ ...x, escalated: true, events: [...x.events, event('escalated', 'family', { actorName: familyName(), meta: number })] })),
        addNote: (id, note) => patchIncident(id, (x) => ({ ...x, events: [...x.events, event('note', 'family', { actorName: familyName(), note })] })),
        resolve: (id, reason, note) => {
          patchIncident(id, (x) => ({
            ...x, status: 'resolved', resolution: { reason, note, at: now() },
            events: [...x.events, event('resolved', 'family', { actorName: familyName(), note, meta: reason })],
          }));
          notify({ audience: 'senior', kind: 'incident_resolved', at: now(), params: { name: familyName() } });
        },
        assignVolunteer: (incidentId, volunteerId, priority, reason) => {
          const visit: VisitRecord = {
            id: uid(), incidentId, volunteerId, status: 'assigned', priority, reason, assignedAt: now(), assignedBy: familyName(),
            checklist: {}, moreHelp: 'none', notes: '', followUp: false,
          };
          set((s) => ({ visits: [visit, ...s.visits] }));
          patchIncident(incidentId, (x) => ({
            ...x, status: 'volunteer_assigned', visitId: visit.id, responsible: x.responsible || familyName(),
            events: [...x.events, event('volunteer_assigned', 'family', { actorName: familyName(), meta: volunteerName(volunteerId) })],
          }));
          if (volunteerId === get().myVolunteerId)
            notify({ audience: 'volunteer', kind: 'visit_request', at: now(), params: { name: seniorName() } });
        },

        acceptVisit: (id) => {
          const v = get().visits.find((x) => x.id === id);
          if (!v || v.status !== 'assigned') return;
          patchVisit(id, (x) => ({ ...x, status: 'accepted', acceptedAt: now() }));
          if (v.incidentId)
            patchIncident(v.incidentId, (x) => ({ ...x, events: [...x.events, event('volunteer_accepted', 'volunteer', { actorName: volunteerName(v.volunteerId) })] }));
          notify({ audience: 'family', kind: 'volunteer_on_way', at: now(), params: { name: volunteerName(v.volunteerId) } });
          notify({ audience: 'senior', kind: 'volunteer_assigned', at: now(), params: { name: volunteerName(v.volunteerId) } });
        },
        declineVisit: (id) => {
          const v = get().visits.find((x) => x.id === id);
          if (!v) return;
          patchVisit(id, (x) => ({ ...x, status: 'declined', declinedAt: now() }));
          if (v.incidentId)
            patchIncident(v.incidentId, (x) => ({
              ...x, status: 'acknowledged', visitId: undefined,
              events: [...x.events, event('volunteer_declined', 'volunteer', { actorName: volunteerName(v.volunteerId) })],
            }));
        },
        markArrived: (id) => {
          const v = get().visits.find((x) => x.id === id);
          if (!v || v.arrivedAt) return;
          patchVisit(id, (x) => ({ ...x, status: 'arrived', arrivedAt: now(), checklist: { ...x.checklist, reached: true } }));
          if (v.incidentId)
            patchIncident(v.incidentId, (x) => ({
              ...x, status: 'volunteer_on_site', events: [...x.events, event('volunteer_arrived', 'volunteer', { actorName: volunteerName(v.volunteerId) })],
            }));
        },
        setChecklist: (id, key, value) => patchVisit(id, (x) => ({ ...x, checklist: { ...x.checklist, [key]: value } })),
        updateVisit: (id, p) => patchVisit(id, (x) => ({ ...x, ...p })),
        completeVisit: (id) => {
          const v = get().visits.find((x) => x.id === id);
          if (!v || !v.arrivedAt || !v.outcome || v.completedAt) return;
          patchVisit(id, (x) => ({ ...x, status: 'completed', completedAt: now() }));
          if (v.incidentId)
            patchIncident(v.incidentId, (x) => ({
              ...x, status: v.outcome === 'safe_well' || v.outcome === 'safe_needs_support' ? 'contact_made' : x.status,
              events: [...x.events, event('visit_completed', 'volunteer', { actorName: volunteerName(v.volunteerId), meta: v.outcome, note: v.notes })],
            }));
          notify({ audience: 'family', kind: 'visit_completed', at: now(), params: { name: volunteerName(v.volunteerId) } });
        },

        markNotificationsRead: (audience) =>
          set((s) => ({ notifications: s.notifications.map((n) => (n.audience === audience ? { ...n, read: true } : n)) })),
        setWorkOffline: (workOffline) => {
          set({ workOffline });
          if (!workOffline) void get().flushQueue();
        },
        flushQueue: async () => {
          const { queue, syncing } = get();
          if (syncing || !isOnline()) return 0;
          if (!queue.length) {
            set({ lastSyncAt: now() });
            return 0;
          }
          set({ syncing: true });
          try {
            const { accepted } = await syncService.push(queue);
            const done = queue.filter((q) => accepted.includes(q.id));
            const ids = new Set(done.map((q) => q.refId));
            const mark = <T extends { id: string; sync: SyncState }>(l: T[]) => l.map((x) => (ids.has(x.id) ? { ...x, sync: 'synced' as const } : x));
            set((s) => ({
              checkins: mark(s.checkins), readings: mark(s.readings), medLogs: mark(s.medLogs), appointments: mark(s.appointments),
              activity: mark(s.activity), incidents: mark(s.incidents),
              queue: s.queue.filter((q) => !accepted.includes(q.id)),
              notifications: [...done.flatMap((q) => q.notify.map((n) => ({ ...n, id: uid(), read: false }))), ...s.notifications].slice(0, 100),
              lastSyncAt: now(),
            }));
            return done.length;
          } finally {
            set({ syncing: false });
          }
        },
      };
    },
    {
      name: 'parvah-app',
      version: 1,
      storage: createJSONStorage(() => indexedDbStorage),
      partialize: ({ syncing: _s, ...rest }) => {
        void _s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as Partial<AppState>;
      },
    },
  ),
);

export const todayKey = () => dayKey();
