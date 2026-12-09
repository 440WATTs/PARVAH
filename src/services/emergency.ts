/**
 * Emergency numbers open the phone's own dialer through tel: links.
 * PARVAH never calls on the person's behalf and never claims records were sent
 * to emergency services: no such integration exists.
 */
export const EMERGENCY_NUMBERS = { emergency: '112', ambulance: '108', elderline: '14567' } as const;

export const telHref = (num: string) => `tel:${num.replace(/[^\d+]/g, '')}`;

export const dial = (num: string) => {
  window.location.href = telHref(num);
};
