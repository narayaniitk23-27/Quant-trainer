import { type Q, q, eq, gcd } from './rational';
import type { Question } from './generate';

export type Parsed = { value: Q; form: 'int' | 'dec' | 'frac'; reduced: boolean };
export function parseAnswer(raw: string): Parsed | null {
  const s = raw.trim().replace(/\u2212/g, '-').replace(/\s+/g, '');
  if (s.length > 15) return null;
  let m = /^(-?)(\d+)\/(\d+)$/.exec(s);
  if (m) { const n = +m[2], d = +m[3]; if (!d) return null; return { value: q(m[1] ? -n : n, d), form: 'frac', reduced: gcd(n, d) === 1 }; }
  m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || !(m[2] + (m[3] ?? ''))) return null;
  const f = m[3] ?? '', n = +(m[2] + f);
  return { value: q(m[1] ? -n : n, 10 ** f.length), form: f ? 'dec' : 'int', reduced: true };
}
/** 'invalid' = not a number (don't penalise); otherwise correct/wrong. */
export function checkAnswer(question: Question, raw: string): 'correct' | 'wrong' | 'invalid' {
  const p = parseAnswer(raw);
  if (!p) return 'invalid';
  if (question.kind === 'frac' && question.answer.d !== 1)   // fraction answers must be p/q in lowest terms (decimal form: later)
    return p.form === 'frac' && p.reduced && eq(p.value, question.answer) ? 'correct' : 'wrong';
  if (p.form === 'frac') return 'wrong';
  return eq(p.value, question.answer) ? 'correct' : 'wrong';   // -30 == -30.00
}
