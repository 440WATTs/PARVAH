import { z } from 'zod';
import type { TFunction } from 'i18next';

/** Error messages are i18n keys, optionally with "|min|max" params; translate with `tr`. */
export const tr = (t: TFunction, msg?: string) => {
  if (!msg) return undefined;
  const [key, min, max] = msg.split('|');
  return t(key, { min, max });
};

const phoneOk = (v: string) => {
  const d = v.replace(/\D/g, '');
  return d.length >= 8 && d.length <= 13;
};
const optionalPhone = z.string().trim().refine((v) => !v || phoneOk(v), 'circle.phoneError');

export const medSchema = z
  .object({
    name: z.string().trim().min(1, 'meds.nameError'),
    strength: z.string().trim(),
    dosage: z.string().trim(),
    frequency: z.enum(['daily', 'as_needed']),
    times: z.array(z.object({ value: z.string() })),
    startDate: z.string(),
    endDate: z.string(),
    doctor: z.string().trim(),
    notes: z.string().trim(),
  })
  .refine((d) => d.frequency === 'as_needed' || d.times.some((x) => x.value), { path: ['times'], message: 'meds.timeError' });
export type MedForm = z.infer<typeof medSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'circle.nameError'),
  relationship: z.enum(['son', 'daughter', 'spouse', 'brother', 'sister', 'grandchild', 'relative', 'neighbour', 'friend', 'other']),
  phone: z.string().trim().refine(phoneOk, 'circle.phoneError'),
  altPhone: optionalPhone,
  location: z.string().trim(),
  priority: z.enum(['primary', 'backup', 'other']),
  channel: z.enum(['call', 'sms', 'whatsapp', 'app']),
  isEmergency: z.boolean(),
});
export type ContactForm = z.infer<typeof contactSchema>;

export const doctorSchema = z.object({
  name: z.string().trim().min(1, 'doctors.nameError'),
  specialty: z.string().trim(),
  clinic: z.string().trim(),
  phc: z.string().trim(),
  phone: optionalPhone,
  address: z.string().trim(),
  nextAppointment: z.string(),
  notes: z.string().trim(),
});
export type DoctorForm = z.infer<typeof doctorSchema>;

export const apptSchema = z.object({
  doctorName: z.string().trim().min(1, 'appt.doctorError'),
  clinic: z.string().trim(),
  phone: optionalPhone,
  datetime: z.string().min(1, 'appt.dateError'),
  notes: z.string().trim(),
  instructions: z.string().trim(),
  documents: z.string().trim(),
  reminder: z.enum(['none', 'day_before', 'same_day']),
});
export type ApptForm = z.infer<typeof apptSchema>;

const num = (min: number, max: number) =>
  z.number({ error: `health.rangeError|${min}|${max}` }).min(min, `health.rangeError|${min}|${max}`).max(max, `health.rangeError|${min}|${max}`);

export const READING_RANGES = { systolic: [60, 260], diastolic: [30, 160], pulse: [30, 220], 'mg/dL': [20, 600], 'mmol/L': [1, 33], kg: [20, 250] } as const;

export const readingSchema = z
  .object({
    type: z.enum(['bp', 'sugar', 'weight']),
    systolic: z.number().optional(),
    diastolic: z.number().optional(),
    pulse: z.number().optional(),
    value: z.number().optional(),
    unit: z.string(),
    context: z.string(),
    at: z.string().min(1, 'common.required'),
    recordedBy: z.enum(['self', 'family', 'health_worker']),
    notes: z.string().trim(),
  })
  .superRefine((d, ctx) => {
    const check = (field: 'systolic' | 'diastolic' | 'pulse' | 'value', range: readonly [number, number], required: boolean) => {
      const v = d[field];
      if (v === undefined || Number.isNaN(v)) {
        if (required) ctx.addIssue({ code: 'custom', path: [field], message: `health.rangeError|${range[0]}|${range[1]}` });
        return;
      }
      const r = num(range[0], range[1]).safeParse(v);
      if (!r.success) ctx.addIssue({ code: 'custom', path: [field], message: `health.rangeError|${range[0]}|${range[1]}` });
    };
    if (d.type === 'bp') {
      check('systolic', READING_RANGES.systolic, true);
      check('diastolic', READING_RANGES.diastolic, true);
      check('pulse', READING_RANGES.pulse, false);
    } else {
      check('value', READING_RANGES[d.unit as 'kg' | 'mg/dL' | 'mmol/L'] ?? [0, 1000], true);
    }
  });
export type ReadingForm = z.infer<typeof readingSchema>;
