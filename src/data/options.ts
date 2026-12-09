import type { Relationship, VolunteerSkill } from '../types';

export const CONDITIONS = [
  'diabetes', 'hypertension', 'heart', 'arthritis', 'asthma', 'mobility', 'vision', 'hearing',
] as const;
export const NO_CONDITIONS = 'none';
export const PREFER_NOT = 'prefer_not';

export const RELATIONSHIPS: Relationship[] = [
  'son', 'daughter', 'spouse', 'brother', 'sister', 'grandchild', 'relative', 'neighbour', 'friend', 'other',
];

export const SKILLS: VolunteerSkill[] = ['walking', 'first_aid', 'language', 'vehicle', 'medicine_pickup', 'tech_help'];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const SKIP_REASONS = ['unwell', 'ran_out', 'doctor_advised', 'side_effects', 'other'] as const;

export const COUNTRY_CODES = [
  { code: '+91', label: '+91 India', digits: 10, pattern: /^[6-9]\d{9}$/ },
  { code: '+977', label: '+977 Nepal', digits: 10, pattern: /^9\d{9}$/ },
  { code: '+975', label: '+975 Bhutan', digits: 8, pattern: /^[17]\d{7}$/ },
];
