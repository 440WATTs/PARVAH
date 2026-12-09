import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useApp } from './app';
import { useUi } from './prefs';
import { dosesFor, pendingRecords, seniorStatus } from './selectors';
import type { Medication, MedicationLog } from '../types';

const med: Medication = {
  id: 'm1', name: 'Amlodipine', strength: '5 mg', dosage: '1 tablet', frequency: 'daily', times: ['08:00', '20:00'],
  startDate: '2026-01-01', endDate: '', doctor: '', notes: '', createdAt: '2026-01-01T00:00:00.000Z',
};
const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`);

describe('dosesFor', () => {
  it('moves from upcoming to due to not confirmed — never "missed"', () => {
    const day = '2026-12-08';
    const s = (hhmm: string) => dosesFor([med], [], day, at(day, hhmm))[0].status;
    expect(s('07:00')).toBe('upcoming');
    expect(s('07:45')).toBe('due');
    expect(s('09:59')).toBe('due');
    expect(s('10:01')).toBe('not_confirmed');
  });

  it('uses the log, and treats past days without a log as not confirmed', () => {
    const log: MedicationLog = { id: 'l1', medId: 'm1', date: '2026-12-07', time: '08:00', status: 'taken', at: '', sync: 'synced' };
    const doses = dosesFor([med], [log], '2026-12-07', at('2026-12-08', '12:00'));
    expect(doses.map((d) => d.status)).toEqual(['taken', 'not_confirmed']);
  });

  it('skips medicines outside their dates and sorts by time', () => {
    expect(dosesFor([{ ...med, startDate: '2027-01-01' }], [], '2026-12-08')).toEqual([]);
    expect(dosesFor([{ ...med, times: ['20:00', '08:00'] }], [], '2026-12-08', at('2026-12-08', '06:00')).map((d) => d.time)).toEqual(['08:00', '20:00']);
  });
});

describe('store', () => {
  beforeEach(() => {
    useUi.getState().setNetwork(true); // Node has no navigator.onLine
    useApp.getState().deleteAllData();
    useApp.getState().setWorkOffline(false);
  });

  it('ignores a second check-in within a minute', () => {
    expect(useApp.getState().checkIn()).toBe('ok');
    expect(useApp.getState().checkIn()).toBe('duplicate');
    expect(useApp.getState().checkins).toHaveLength(1);
  });

  it('queues records while offline and shares them on flush', async () => {
    useApp.getState().setWorkOffline(true);
    useApp.getState().checkIn();
    expect(useApp.getState().checkins[0].sync).toBe('pending');
    expect(pendingRecords(useApp.getState())).toHaveLength(1);
    // Family must not see an unshared check-in.
    expect(seniorStatus(useApp.getState()).key).not.toBe('checked_in');

    useApp.getState().setWorkOffline(false); // going back online starts the flush by itself
    await vi.waitFor(() => expect(useApp.getState().queue).toHaveLength(0), { timeout: 3000 });
    expect(useApp.getState().checkins[0].sync).toBe('synced');
    expect(seniorStatus(useApp.getState()).key).toBe('checked_in');
  });

  it('family status follows an SOS through to resolution and never says "safe"', () => {
    const inc = useApp.getState().raiseSOS();
    expect(seniorStatus(useApp.getState()).key).toBe('assistance_requested');
    useApp.getState().acknowledge(inc.id);
    expect(seniorStatus(useApp.getState()).key).toBe('incident_in_progress');
    useApp.getState().markContact(inc.id);
    expect(seniorStatus(useApp.getState()).key).toBe('contact_established');
    useApp.getState().resolve(inc.id, 'senior_safe', '');
    expect(seniorStatus(useApp.getState()).key).not.toMatch(/safe/);
  });

  it('a volunteer cannot complete a visit before arriving and choosing an outcome', () => {
    const inc = useApp.getState().startWelfareCheck();
    useApp.getState().saveMyVolunteer({ name: 'Karma', phone: '9800000000', ward: '4', village: 'Temi', skills: [], available: true });
    const vid = useApp.getState().myVolunteerId!;
    useApp.getState().assignVolunteer(inc.id, vid, 'urgent', 'Please check');
    const visit = useApp.getState().visits[0];
    const status = () => useApp.getState().visits[0].status;
    useApp.getState().acceptVisit(visit.id);
    useApp.getState().completeVisit(visit.id);
    expect(status()).not.toBe('completed'); // not arrived yet
    useApp.getState().markArrived(visit.id);
    useApp.getState().completeVisit(visit.id);
    expect(status()).not.toBe('completed'); // no outcome yet
    useApp.getState().updateVisit(visit.id, { outcome: 'safe_well' });
    useApp.getState().completeVisit(visit.id);
    expect(status()).toBe('completed');
    expect(useApp.getState().incidents[0].status).toBe('contact_made');
  });
});
