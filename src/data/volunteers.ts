import type { Volunteer } from '../types';

/**
 * Community volunteer roster for the ward. In production this comes from the
 * ward coordinator's verified register. These people are fictional.
 */
export const ROSTER: Volunteer[] = [
  { id: 'vol-pema', name: 'Pema Lhamu Bhutia', phone: '9800000101', ward: 'Ward 4', village: 'Temi', skills: ['walking', 'first_aid', 'language'], verified: true, available: true },
  { id: 'vol-suraj', name: 'Suraj Rai', phone: '9800000102', ward: 'Ward 4', village: 'Temi', skills: ['vehicle', 'medicine_pickup'], verified: true, available: true },
  { id: 'vol-anita', name: 'Anita Gurung', phone: '9800000103', ward: 'Ward 5', village: 'Namchi', skills: ['first_aid', 'tech_help', 'language'], verified: true, available: false },
];
