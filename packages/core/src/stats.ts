/** Stats live in a plain .txt file the user keeps (header line + one JSON object per line). Nothing is stored in the browser. */
export type RunStat = { at: number; score: number; correct: number; wrong: number; skipped: number; total: number; minutes: number; standard: boolean };
export type Store = { runs: RunStat[]; baseQuits: number; sessionQuits: number };
export const emptyStore = (): Store => ({ runs: [], baseQuits: 0, sessionQuits: 0 });
export const quitsOf = (s: Store) => s.baseQuits + s.sessionQuits;

const HEADER = '# 80in8 stats v1 - keep this file and load it in the Stats tab next time to see your history';
export function serializeStats(s: Store): string {
  return [HEADER, JSON.stringify({ type: 'quits', count: quitsOf(s) }), ...s.runs.map((r) => JSON.stringify({ type: 'run', ...r }))].join('\n') + '\n';
}
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
/** Returns null if the text has no recognisable stats lines. Bad lines are skipped. */
export function parseStats(text: string): { runs: RunStat[]; quits: number } | null {
  const runs: RunStat[] = []; let quits = 0, ok = false;
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith('{')) continue;
    try {
      const o = JSON.parse(line);
      if (o.type === 'quits' && num(o.count)) { quits = Math.max(quits, o.count); ok = true; }
      else if (o.type === 'run' && (['at', 'score', 'correct', 'wrong', 'skipped', 'total', 'minutes'] as const).every((k) => num(o[k]))) {
        runs.push({ at: o.at, score: o.score, correct: o.correct, wrong: o.wrong, skipped: o.skipped, total: o.total, minutes: o.minutes, standard: o.standard === true }); ok = true;
      }
    } catch { /* skip bad line */ }
  }
  return ok ? { runs, quits } : null;
}
/** Loading the same file twice never double-counts: runs are matched by timestamp, quits by max. */
export function mergeImport(s: Store, f: { runs: RunStat[]; quits: number }): Store {
  const seen = new Set(s.runs.map((r) => r.at));
  return { ...s, runs: [...s.runs, ...f.runs.filter((r) => !seen.has(r.at))].sort((a, b) => a.at - b.at), baseQuits: Math.max(s.baseQuits, f.quits) };
}
export function summarize(s: Store) {
  const std = s.runs.filter((r) => r.standard), last = s.runs.slice(-10);
  const right = s.runs.reduce((a, r) => a + r.correct, 0), wrong = s.runs.reduce((a, r) => a + r.wrong, 0);
  return {
    count: s.runs.length, quits: quitsOf(s),
    bestStandard: std.length ? Math.max(...std.map((r) => r.score)) : null,
    avgLast10: last.length ? last.reduce((a, r) => a + r.score, 0) / last.length : null,
    accuracy: right + wrong ? (100 * right) / (right + wrong) : null,
  };
}
