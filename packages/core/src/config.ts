export type Op = 'add' | 'sub' | 'mul' | 'div';
export type NumType = 'int' | 'dec' | 'frac';
export type AnswerMode = { kind: 'typed' } | { kind: 'mcq'; options: 3 | 4 | 5 };
export interface Config {
  ops: Op[]; numTypes: NumType[];
  maxDigits: 1 | 2 | 3;          // digits per term
  decimalPlaces: 2 | 3 | 4;      // max decimal places for decimal terms
  allowNegatives: boolean;       // negative answers allowed; forces typed answers
  answerMode: AnswerMode;
  minutes: number;               // 2-8
  questionCount: number;         // 20-80, multiples of 10
}
/** Fixed, not configurable. */
export const SCORING = { correct: 1, wrong: -1, skip: 0 } as const;
export const ALL_OPS: Op[] = ['add', 'sub', 'mul', 'div'];
export const ALL_TYPES: NumType[] = ['int', 'dec', 'frac'];
/** "Standard 80 in 8" - the recommended settings. */
export const RECOMMENDED: Config = { ops: ALL_OPS, numTypes: ALL_TYPES, maxDigits: 3, decimalPlaces: 2, allowNegatives: true, answerMode: { kind: 'typed' }, minutes: 8, questionCount: 80 };
export function normalizeConfig(c: Config): Config {
  const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
  return {
    ...c,
    ops: c.ops.length ? c.ops : ALL_OPS,
    numTypes: c.numTypes.length ? c.numTypes : ALL_TYPES,
    minutes: Math.round(clamp(c.minutes, 2, 8)),
    questionCount: clamp(Math.round(c.questionCount / 10) * 10, 20, 80),
    answerMode: c.allowNegatives ? { kind: 'typed' } : c.answerMode,
  };
}
export const secondsPerQuestion = (c: Config) => (c.minutes * 60) / c.questionCount;
export const isRecommended = (c: Config) => JSON.stringify(normalizeConfig(c)) === JSON.stringify(RECOMMENDED);
