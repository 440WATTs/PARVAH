import { describe, expect, it } from 'vitest';
import { matchIntent } from './intents';
import en from '../i18n/en';
import hi from '../i18n/hi';
import ne from '../i18n/ne';

describe('matchIntent', () => {
  it.each([
    ['Record my blood pressure', 'record_bp'],
    ['Mera BP note karo', 'record_bp'],
    ['When is my next doctor appointment?', 'appointment'],
    ['Which medicine now?', 'medicine'],
    ['I need help', 'help'],
    ['I am safe', 'checkin'],
    ['what is the weather', 'unknown'],
  ])('%s → %s', (q, kind) => expect(matchIntent(q).kind).toBe(kind));

  it('finds the relationship in a call request', () => {
    expect(matchIntent('Call my daughter')).toEqual({ kind: 'call', relationship: 'daughter' });
    expect(matchIntent('बेटे को फ़ोन करो')).toEqual({ kind: 'call', relationship: 'son' });
    expect(matchIntent('छोरीलाई फोन गर्नुहोस्')).toEqual({ kind: 'call', relationship: 'daughter' });
    expect(matchIntent('phone someone')).toEqual({ kind: 'call', relationship: undefined });
  });

  // The "Try asking" chips must each do something in every language.
  const expected = ['record_bp', 'medicine', 'call', 'help', 'appointment'];
  it.each([['en', en], ['hi', hi], ['ne', ne]] as const)('%s voice prompts all match an intent', (_, msgs) => {
    expect(msgs.voice.prompts.map((p) => matchIntent(p).kind)).toEqual(expected);
  });

  it('the check-in button label is itself understood as a check-in', () => {
    for (const m of [en, hi, ne]) expect(matchIntent(m.checkin.button).kind).toBe('checkin');
  });
});
