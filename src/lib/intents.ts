import type { Relationship } from '../types';

export type Intent =
  | { kind: 'record_bp' }
  | { kind: 'call'; relationship?: Relationship }
  | { kind: 'appointment' }
  | { kind: 'medicine' }
  | { kind: 'help' }
  | { kind: 'checkin' }
  | { kind: 'unknown' };

/**
 * Keyword matcher for English, romanised Hindi (Hinglish), Hindi and Nepali.
 * shortcut: keyword rules only, no NLU; swap for a language model service when one is integrated.
 */
const REL: [Relationship, RegExp][] = [
  ['son', /\b(son|bet[ae]y?|beta)\b|बेटा|बेटे|छोरा|छोरालाई/i],
  ['daughter', /\b(daughter|beti)\b|बेटी|छोरी/i],
  ['spouse', /\b(wife|husband|spouse|patni|pati)\b|पत्नी|पति|श्रीमती|श्रीमान/i],
  ['brother', /\b(brother|bhai|bhaiya)\b|भाई|भाइ|दाजु/i],
  ['sister', /\b(sister|behen|bahan|didi)\b|बहन|दीदी|दिदी|बहिनी/i],
  ['grandchild', /\b(grand(son|daughter|child)|pota|poti|nati)\b|पोता|पोती|नाती|नातिनी/i],
  ['neighbour', /\b(neighbou?r|padosi)\b|पड़ोसी|पडोसी|छिमेकी/i],
  ['friend', /\b(friend|dost)\b|दोस्त|मित्र|साथी/i],
];

export function matchIntent(input: string): Intent {
  const s = input.toLowerCase();
  if (/\b(blood ?pressure|bp|sugar|weight)\b|बीपी|ब्लड प्रेशर|रक्तचाप|शुगर|वजन|तौल/.test(s) && /\b(record|add|note|likh|darj)|रिकॉर्ड|दर्ज|लिख|राख|नोट/.test(s))
    return { kind: 'record_bp' };
  if (/\b(call|phone|ring|baat)\b|कॉल|फोन|फ़ोन|बात/.test(s)) {
    const rel = REL.find(([, re]) => re.test(s));
    return { kind: 'call', relationship: rel?.[0] };
  }
  if (/\b(appointment|doctor|clinic|checkup)\b|डॉक्टर|डाक्टर|अपॉइंटमेंट|चिकित्सक|जाँच|जांच/.test(s)) return { kind: 'appointment' };
  if (/\b(dawa|dawai|medicine|tablet|pill|goli)\b|दवा|दवाई|औषधि|ओखती|गोली|औषधी/.test(s)) return { kind: 'medicine' };
  if (/\b(help|madad|madat|emergency|bachao)\b|मदद|सहायता|सहयोग|बचाउ|बचाओ|आपतकाल|आपात/.test(s)) return { kind: 'help' };
  if (/\b(i am safe|i'm safe|i am fine|check ?in)\b|ठीक हूँ|ठीक छु|सुरक्षित/.test(s)) return { kind: 'checkin' };
  return { kind: 'unknown' };
}
