import { describe, it, expect } from 'vitest';
import { emptyStore, mergeImport, parseStats, serializeStats, summarize, RECOMMENDED, createRng, generateTest, checkAnswer, parseAnswer, eq, q, type Config, type Question } from './index';

const mk = (kind: Question['kind'], answer: ReturnType<typeof q>): Question => ({ id: 0, text: '', kind, answer, answerText: '' });

describe('answer checking', () => {
  it('accepts -30 for 30.15 - 60.15, in any equivalent form', () => {
    const Q = mk('dec', q(-30));
    for (const s of ['-30', '-30.00', '−30', ' -30.0 ']) expect(checkAnswer(Q, s)).toBe('correct');
    expect(checkAnswer(Q, '30')).toBe('wrong'); expect(checkAnswer(Q, 'abc')).toBe('invalid');
  });
  it('fraction answers must be lowest-terms p/q (decimal form later)', () => {
    const Q = mk('frac', q(3, 4));
    expect(checkAnswer(Q, '3/4')).toBe('correct');
    expect(checkAnswer(Q, '6/8')).toBe('wrong'); expect(checkAnswer(Q, '0.75')).toBe('wrong');
    expect(parseAnswer('.75')!.value).toEqual(q(3, 4));
  });
});

describe('generator', () => {
  it('default run: 80 unique questions, each one self-consistent', () => {
    const qs = generateTest(RECOMMENDED, createRng(1));
    expect(qs).toHaveLength(80); expect(new Set(qs.map((x) => x.text)).size).toBe(80);
    for (const x of qs) expect(checkAnswer(x, x.answerText)).toBe('correct');
  });
  it('different runs differ', () => {
    expect(generateTest(RECOMMENDED).map((x) => x.text)).not.toEqual(generateTest(RECOMMENDED).map((x) => x.text));
  });
  it('division is exact integers only', () => {
    for (const x of generateTest({ ...RECOMMENDED, ops: ['div'] }, createRng(2))) {
      const [a, b] = x.text.split(' ÷ ').map(Number);
      expect(Number.isInteger(a) && Number.isInteger(b) && a % b === 0 && a / b === x.answer.n && x.answer.d === 1).toBe(true);
    }
  });
  it('arithmetic matches the question text (int add/sub/mul)', () => {
    for (const x of generateTest({ ...RECOMMENDED, numTypes: ['int'], ops: ['add', 'sub', 'mul'] }, createRng(3))) {
      const [a, o, b] = x.text.split(' '); const A = +a, B = +b;
      expect(x.answer.n).toBe(o === '+' ? A + B : o === '−' ? A - B : A * B);
    }
  });
  it('no negatives + options: non-negative answers, distinct options, correct one present', () => {
    for (const cnt of [3, 4, 5] as const) {
      const cfg: Config = { ...RECOMMENDED, allowNegatives: false, answerMode: { kind: 'mcq', options: cnt } };
      for (const x of generateTest(cfg, createRng(cnt))) {
        expect(x.answer.n).toBeGreaterThan(0);
        expect(x.options).toHaveLength(cnt); expect(new Set(x.options).size).toBe(cnt);
        expect(eq(parseAnswer(x.options![x.correctIndex!])!.value, x.answer)).toBe(true);
      }
    }
  });
  it('negatives on forces typed answers', () => {
    expect(generateTest({ ...RECOMMENDED, answerMode: { kind: 'mcq', options: 4 } }, createRng(4))[0].options).toBeUndefined();
  });
  it('tiny pool (1-digit multiplication) still yields a full set', () => {
    expect(generateTest({ ...RECOMMENDED, ops: ['mul'], numTypes: ['int'], maxDigits: 1 }, createRng(5))).toHaveLength(80);
  });
  it('every config corner generates without hanging or crashing', () => {
    for (const maxDigits of [1, 2, 3] as const) for (const decimalPlaces of [2, 3, 4] as const) for (const allowNegatives of [true, false])
      for (const x of generateTest({ ...RECOMMENDED, maxDigits, decimalPlaces, allowNegatives, answerMode: { kind: 'mcq', options: 5 } }, createRng(9)))
        expect(checkAnswer(x, x.answerText)).toBe('correct');
  });
});

describe('stats file', () => {
  const run = (at: number, score: number, standard = true) => ({ at, score, correct: score, wrong: 0, skipped: 0, total: 80, minutes: 8, standard });
  it('round-trips through text', () => {
    const st = { ...emptyStore(), runs: [run(1, 40), run(2, 55, false)], sessionQuits: 2 };
    const f = parseStats(serializeStats(st))!;
    expect(f.runs).toEqual(st.runs); expect(f.quits).toBe(2);
  });
  it('rejects non-stats files and survives junk lines', () => {
    expect(parseStats('hello world')).toBeNull();
    expect(parseStats('{"type":"run"}\n{not json')).toBeNull();
    expect(parseStats('# x\n{oops\n' + JSON.stringify({ type: 'run', ...run(3, 10) }))!.runs).toHaveLength(1);
  });
  it('loading the same file twice does not double-count', () => {
    const f = { runs: [run(1, 40)], quits: 3 };
    let s = mergeImport(emptyStore(), f); s = mergeImport(s, f);
    expect(s.runs).toHaveLength(1); expect(s.baseQuits).toBe(3);
    expect(summarize({ ...s, sessionQuits: 1 }).quits).toBe(4);
  });
});
