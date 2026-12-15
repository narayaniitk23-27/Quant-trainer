import { type Config, type NumType, type Op, normalizeConfig } from './config';
import { type Q, q, add, sub, mul, gcd } from './rational';
import { type Rng, createRng } from './rng';

export interface Question { id: number; text: string; kind: NumType; answer: Q; answerText: string; options?: string[]; correctIndex?: number }
type Draft = Omit<Question, 'id' | 'options' | 'correctIndex'>;
interface Operand { v: Q; text: string }
const SYM: Record<Op, string> = { add: '+', sub: '−', mul: '×', div: '÷' };

const dpOf = (v: Q) => { for (let k = 0; k <= 8; k++) if (10 ** k % v.d === 0) return k; return 0; };
export function fmtScaled(n: number, dp: number) {
  const s = String(Math.abs(n)).padStart(dp + 1, '0'), sign = n < 0 ? '-' : '';
  return dp ? `${sign}${s.slice(0, -dp)}.${s.slice(-dp)}` : `${sign}${s}`;
}
function fmtAnswer(v: Q, kind: NumType) {
  if (kind === 'frac') return v.d === 1 ? String(v.n) : `${v.n}/${v.d}`;
  const dp = dpOf(v); return fmtScaled(v.n * (10 ** dp / v.d), dp);
}
/** Random number with 1..maxDigits digits (digit count uniform, so sizes mix). */
const digitsNum = (r: Rng, max: number, min = 1) => { const dg = r.int(1, max); return r.int(dg === 1 ? min : 10 ** (dg - 1), 10 ** dg - 1); };

function operand(r: Rng, c: Config, t: NumType, min = 1): Operand {
  if (t === 'int') { const n = digitsNum(r, c.maxDigits, min); return { v: q(n), text: String(n) }; }
  if (t === 'dec') {
    const dp = r.int(1, c.decimalPlaces), ip = digitsNum(r, c.maxDigits);
    let f: number; do f = r.int(1, 10 ** dp - 1); while (f % 10 === 0);   // last decimal digit never 0
    const N = ip * 10 ** dp + f; return { v: q(N, 10 ** dp), text: fmtScaled(N, dp) };
  }
  let p: number, d: number;
  do { d = digitsNum(r, c.maxDigits, 2); p = digitsNum(r, c.maxDigits); } while (gcd(p, d) !== 1);   // coprime p/q
  return { v: q(p, d), text: `${p}/${d}` };
}

function draft(r: Rng, c: Config): Draft {
  for (;;) {
    const op = r.pick(c.ops); let t = r.pick(c.numTypes);
    let a: Operand, b: Operand, ans: Q;
    if (op === 'div') {            // integers only, exact quotient (for now, whatever the number type)
      const d = digitsNum(r, c.maxDigits, 2), mq = Math.floor((10 ** c.maxDigits - 1) / d);
      if (mq < 2) continue;
      const k = r.int(2, mq); t = 'int';
      a = { v: q(d * k), text: String(d * k) }; b = { v: q(d), text: String(d) }; ans = q(k);
    } else if (op === 'mul') {     // decimal x: integer times decimal, so the answer stays clean
      if (t === 'dec') { const x = operand(r, c, 'int', 2), y = operand(r, c, 'dec'); [a, b] = r.int(0, 1) ? [x, y] : [y, x]; }
      else { a = operand(r, c, t, 2); b = operand(r, c, t, 2); }
      ans = mul(a.v, b.v);
    } else {
      a = operand(r, c, t); b = operand(r, c, t);
      if (op === 'sub' && !c.allowNegatives && a.v.n * b.v.d < b.v.n * a.v.d) [a, b] = [b, a];
      ans = op === 'add' ? add(a.v, b.v) : sub(a.v, b.v);
    }
    if (ans.n === 0) continue;
    return { text: `${a.text} ${SYM[op]} ${b.text}`, kind: t, answer: ans, answerText: fmtAnswer(ans, t) };
  }
}

/** Plausible wrong options (last-digit, +-10, whole-number slips; fraction numerator/denominator slips). Negatives are never on in MCQ. */
function optionsFor(r: Rng, x: Draft, n: number) {
  const a = x.answer, key = (v: Q) => `${v.n}/${v.d}`, wrong = new Map<string, string>();
  const asFrac = x.kind === 'frac' && a.d !== 1, dp = asFrac ? 0 : dpOf(a), sc = asFrac ? 0 : a.n * 10 ** dp / a.d;
  const put = (v: Q, label: string) => { if (v.n > 0 && v.d > 0 && key(v) !== key(a) && !wrong.has(key(v))) wrong.set(key(v), label); };
  const putS = (S: number) => put(q(S, 10 ** dp), fmtScaled(S, dp));
  const putF = (p: number, d: number) => { if (p > 0 && d > 0) put(q(p, d), q(p, d).d === 1 ? String(q(p, d).n) : `${q(p, d).n}/${q(p, d).d}`); };
  if (asFrac) {
    r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [1, 1], [-1, -1]]).forEach(([dn, dd]) => putF(a.n + dn, a.d + dd));
    putF(a.d, a.n);
    for (let k = 3; wrong.size < n - 1; k++) { putF(a.n + k, a.d); putF(a.n, a.d + k); }
  } else {
    const base = [1, 2, 3, 5, 10, 11, 20, 100, 10 ** dp];
    r.shuffle(base.flatMap((d) => [d, -d])).forEach((d) => putS(sc + d));
    for (let k = 1; wrong.size < n - 1; k++) { putS(sc + k); putS(sc + 7 * k); }
  }
  const correct = asFrac ? x.answerText : fmtScaled(sc, dp);
  const options = r.shuffle([correct, ...[...wrong.values()].slice(0, n - 1)]);
  return { options, correctIndex: options.indexOf(correct) };
}

/** A fresh question set: unique within the run; if the pool is too small to stay unique, falls back to repeats. */
export function generateTest(cfg: Config, r: Rng = createRng()): Question[] {
  const c = normalizeConfig(cfg), seen = new Set<string>(), out: Question[] = [];
  for (let i = 0; i < c.questionCount; i++) {
    let x = draft(r, c);
    for (let t = 0; t < 60 && seen.has(x.text); t++) x = draft(r, c);
    seen.add(x.text);
    out.push({ id: i, ...x, ...(c.answerMode.kind === 'mcq' ? optionsFor(r, x, c.answerMode.options) : {}) });
  }
  return out;
}
