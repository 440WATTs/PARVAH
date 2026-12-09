export type Role = 'senior' | 'family' | 'volunteer';
export type Language = 'en' | 'hi' | 'ne';
export type SyncState = 'synced' | 'pending';

export interface Session {
  userId: string;
  countryCode: string;
  phone?: string;
  /** false until a real verification provider confirms the number */
  phoneVerified: boolean;
  startedAt: string;
}

export interface SeniorProfile {
  fullName: string;
  preferredName: string;
  age?: number;
  dob?: string;
  gender?: '' | 'female' | 'male' | 'other' | 'prefer_not';
  language: Language;
  village: string;
  ward: string;
  address: string;
  conditions: string[];
  customConditions: string[];
  allergies: string;
  medicalNotes: string;
  mobilityNeeds: string;
  emergencyInstructions: string;
  bloodGroup: string;
}

export type Relationship =
  | 'son' | 'daughter' | 'spouse' | 'brother' | 'sister' | 'grandchild' | 'relative' | 'neighbour' | 'friend' | 'other';
export type ContactPriority = 'primary' | 'backup' | 'other';
export type NotifyChannel = 'call' | 'sms' | 'whatsapp' | 'app';

export interface TrustedContact {
  id: string;
  name: string;
  relationship: Relationship;
  phone: string;
  altPhone: string;
  location: string;
  priority: ContactPriority;
  channel: NotifyChannel;
  isEmergency: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  clinic: string;
  phc: string;
  phone: string;
  address: string;
  nextAppointment: string;
  notes: string;
}

export type MedFrequency = 'daily' | 'as_needed';
export interface Medication {
  id: string;
  name: string;
  strength: string;
  dosage: string;
  frequency: MedFrequency;
  times: string[]; // HH:mm
  startDate: string; // yyyy-mm-dd
  endDate: string;
  doctor: string;
  notes: string;
  createdAt: string;
}

export type DoseLogStatus = 'taken' | 'skipped' | 'snoozed';
/** What the UI shows. "not_confirmed" means no self-report, never "missed". */
export type DoseStatus = 'upcoming' | 'due' | DoseLogStatus | 'not_confirmed';
export interface MedicationLog {
  id: string;
  medId: string;
  date: string;
  time: string;
  status: DoseLogStatus;
  reason?: string;
  snoozeUntil?: string;
  at: string;
  sync: SyncState;
}

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';
export interface Appointment {
  id: string;
  doctorName: string;
  clinic: string;
  phone: string;
  datetime: string; // yyyy-mm-ddTHH:mm
  notes: string;
  instructions: string;
  documents: string;
  reminder: 'none' | 'day_before' | 'same_day';
  status: AppointmentStatus;
  sync: SyncState;
}

export type ReadingType = 'bp' | 'sugar' | 'weight';
export interface HealthReading {
  id: string;
  type: ReadingType;
  systolic?: number;
  diastolic?: number;
  pulse?: number;
  value?: number;
  unit: string;
  context: string;
  at: string;
  recordedBy: 'self' | 'family' | 'health_worker';
  notes: string;
  sync: SyncState;
}

export interface Checkin {
  id: string;
  at: string;
  source: 'button' | 'timer_return';
  sync: SyncState;
}

export interface CheckOnMeTimer {
  id: string;
  startedAt: string;
  dueAt: string;
  minutes: number;
  overdueRaised: boolean;
}

export type IncidentType = 'sos' | 'missed_checkin' | 'timer_overdue';
export type IncidentStatus =
  | 'open' | 'acknowledged' | 'contact_made' | 'volunteer_assigned' | 'volunteer_on_site' | 'resolved' | 'cancelled';
export type IncidentEventKind =
  | 'created' | 'circle_alerted' | 'acknowledged' | 'contact_made' | 'called_senior' | 'volunteer_assigned'
  | 'volunteer_accepted' | 'volunteer_declined' | 'volunteer_arrived' | 'visit_completed' | 'escalated'
  | 'note' | 'resolved' | 'cancelled_by_senior' | 'senior_returned' | 'synced';

export interface IncidentEvent {
  id: string;
  at: string;
  kind: IncidentEventKind;
  actorRole: Role | 'system';
  actorName?: string;
  note?: string;
  meta?: string;
}

export type ResolutionReason = 'senior_safe' | 'visited' | 'false_alarm' | 'hospital' | 'other';
export interface Incident {
  id: string;
  type: IncidentType;
  status: IncidentStatus;
  createdAt: string;
  createdBy: Role | 'system';
  responsible?: string;
  escalated: boolean;
  visitId?: string;
  events: IncidentEvent[];
  resolution?: { reason: ResolutionReason; note: string; at: string };
  sync: SyncState;
}

export interface CaregiverProfile {
  name: string;
  relationship: Relationship | '';
  phone: string;
  location: string;
}

export type VolunteerSkill = 'walking' | 'first_aid' | 'language' | 'vehicle' | 'medicine_pickup' | 'tech_help';
export interface Volunteer {
  id: string;
  name: string;
  phone: string;
  ward: string;
  village: string;
  skills: VolunteerSkill[];
  verified: boolean;
  available: boolean;
  isMe?: boolean;
}

export type VisitStatus = 'assigned' | 'accepted' | 'declined' | 'arrived' | 'completed';
export type VisitPriority = 'urgent' | 'high' | 'routine';
export type ChecklistKey = 'reached' | 'attempted' | 'contact' | 'wellbeing' | 'family' | 'more_help' | 'referral';
export type VisitOutcome = 'safe_well' | 'safe_needs_support' | 'not_found' | 'referred_health' | 'emergency_called';
export interface VisitRecord {
  id: string;
  incidentId?: string;
  volunteerId: string;
  status: VisitStatus;
  priority: VisitPriority;
  reason: string;
  assignedAt: string;
  assignedBy: string;
  acceptedAt?: string;
  declinedAt?: string;
  arrivedAt?: string;
  completedAt?: string;
  checklist: Partial<Record<ChecklistKey, boolean>>;
  outcome?: VisitOutcome;
  moreHelp: 'none' | 'family' | 'health' | 'emergency';
  notes: string;
  followUp: boolean;
}

export type ConsentKey =
  | 'storeOnDevice' | 'familyHealth' | 'familyMeds' | 'familyReadings' | 'volunteerLocation' | 'volunteerMobility';
export interface ConsentRecord {
  key: ConsentKey;
  granted: boolean;
  at: string;
}

export interface SafetySettings {
  checkinTime: string;
  reminder: 'sound' | 'voice' | 'silent';
  graceMinutes: number;
  primaryContactId: string;
  backupContactId: string;
  emergencyCall: '112' | 'primary';
  voiceAssist: boolean;
}

export type NotificationKind =
  | 'checked_in' | 'help_requested' | 'help_cancelled' | 'incident_ack' | 'volunteer_assigned' | 'volunteer_on_way'
  | 'visit_request' | 'visit_completed' | 'timer_overdue' | 'incident_resolved' | 'welfare_check';
export interface AppNotification {
  id: string;
  at: string;
  audience: Role;
  kind: NotificationKind;
  params: Record<string, string>;
  read: boolean;
}

export type ActivityKind =
  | 'checkin' | 'timer_started' | 'timer_return' | 'dose_taken' | 'dose_skipped' | 'reading_added'
  | 'appointment_added' | 'appointment_completed' | 'help_requested' | 'help_cancelled' | 'medicine_added';
export interface ActivityItem {
  id: string;
  at: string;
  kind: ActivityKind;
  params: Record<string, string>;
  sync: SyncState;
}

export interface QueueItem {
  id: string;
  kind: 'checkin' | 'reading' | 'dose' | 'incident' | 'appointment' | 'activity';
  refId: string;
  at: string;
  notify: Omit<AppNotification, 'id' | 'read'>[];
}

export interface OnboardingState {
  done: number[];
  skipped: number[];
  finished: boolean;
  lastStep: number;
}

export interface WelfareScheme {
  id: string;
  category: 'pension' | 'health' | 'devices' | 'helpline' | 'care';
  name: Record<Language, string>;
  description: Record<Language, string>;
  eligibility: string;
  ageCriteria: string;
  benefits: string;
  documents: string[];
  howToApply: string[];
  department: string;
  portal: string;
  phone?: string;
  lastReviewed: string;
}
