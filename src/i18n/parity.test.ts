import { describe, expect, it } from 'vitest';
import en from './en';
import hi from './hi';
import ne from './ne';

type Tree = { [k: string]: unknown };
/** Flattens to "a.b.0.c" → string, so arrays are compared item by item. */
const flat = (o: unknown, p = ''): Record<string, string> =>
  typeof o === 'string' ? { [p]: o } : Object.entries(o as Tree).reduce((acc, [k, v]) => ({ ...acc, ...flat(v, p ? `${p}.${k}` : k) }), {});
const vars = (s: string) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();

const base = flat(en);

describe.each([['hi', hi], ['ne', ne]] as const)('%s translation', (_, msgs) => {
  const t = flat(msgs);
  it('has exactly the English keys (including array items)', () => {
    expect(Object.keys(t).sort()).toEqual(Object.keys(base).sort());
  });
  it('keeps every {{variable}} of the English text', () => {
    const wrong = Object.keys(base).filter((k) => vars(base[k]).join() !== vars(t[k] ?? '').join());
    expect(wrong).toEqual([]);
  });
  it('has no empty strings and is actually translated', () => {
    expect(Object.entries(t).filter(([, v]) => !v.trim())).toEqual([]);
    // Brand names and pure "{{a}}, {{b}}" templates are rightly identical.
    const BRANDS = /^(app\.|lang\.|common\.system$|voice\.parvah$|circle\.channels\.whatsapp$)/;
    const same = Object.keys(base).filter((k) => /[a-z]{4,}/i.test(base[k].replace(/{{\w+}}/g, '')) && t[k] === base[k] && !BRANDS.test(k));
    expect(same).toEqual([]);
  });
});
