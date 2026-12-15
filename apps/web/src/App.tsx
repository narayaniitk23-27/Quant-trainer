import { useEffect, useRef, useState } from 'react';
import { RECOMMENDED, SCORING, checkAnswer, createRng, emptyStore, generateTest, isRecommended, mergeImport, normalizeConfig, parseStats, quitsOf, summarize, type Config, type NumType, type Op, type Question, type RunStat, type Store } from '@qt/core';
import { cleanName, downloadStats } from './download';

type Tally = { correct: number; wrong: number; skipped: number };
type Screen = { name: 'setup' } | { name: 'test'; cfg: Config; qs: Question[]; run: number } | { name: 'done'; cfg: Config; tally: Tally };
const OPS: [Op, string][] = [['add', '+'], ['sub', '−'], ['mul', '×'], ['div', '÷']];
const TYPES: [NumType, string][] = [['int', 'Integers'], ['dec', 'Decimals'], ['frac', 'Fractions']];
const toggle = <T,>(xs: T[], x: T) => { const n = xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]; return n.length ? n : xs; };
const score = (t: Tally) => t.correct * SCORING.correct + t.wrong * SCORING.wrong;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const describe = (c: Config) => `${c.questionCount} questions in ${c.minutes} min · ${c.ops.map((o) => OPS.find((x) => x[0] === o)![1]).join(' ')} · ${c.numTypes.map((t) => TYPES.find((x) => x[0] === t)![1].toLowerCase()).join(', ')} · up to ${c.maxDigits} digits · ${c.answerMode.kind === 'mcq' ? `${c.answerMode.options} options` : 'typed answers'}`;

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'setup' });
  const [store, setStore] = useState<Store>(emptyStore());   // session only; the .txt file is the only persistence
  const [saveFile, setSaveFile] = useState(false), [fileName, setFileName] = useState('80in8-stats');
  const live = useRef({ store, saveFile, fileName }); live.current = { store, saveFile, fileName };
  const start = (cfg: Config) => { const c = normalizeConfig(cfg); setScreen({ name: 'test', cfg: c, qs: generateTest(c, createRng()), run: Date.now() }); };
  const addQuit = () => setStore((s) => ({ ...s, sessionQuits: s.sessionQuits + 1 }));
  const finish = (cfg: Config, tally: Tally) => {
    const run: RunStat = { at: Date.now(), ...tally, score: score(tally), total: cfg.questionCount, minutes: cfg.minutes, standard: isRecommended(cfg) };
    const next = { ...live.current.store, runs: [...live.current.store.runs, run] };
    setStore(next);
    if (live.current.saveFile) downloadStats(next, live.current.fileName);
    setScreen({ name: 'done', cfg, tally });
  };
  if (screen.name === 'setup') return <Setup store={store} saveFile={saveFile} setSaveFile={setSaveFile} fileName={fileName} setFileName={setFileName} onImport={(f) => setStore((s) => mergeImport(s, f))} onStart={start} />;
  if (screen.name === 'test') {
    const { cfg, qs } = screen;
    return <Test key={screen.run} cfg={cfg} qs={qs} onFinish={(t) => finish(cfg, t)} onQuit={() => { addQuit(); setScreen({ name: 'setup' }); }} onRestart={() => { addQuit(); start(cfg); }} />;
  }
  const { cfg, tally } = screen, left = cfg.questionCount - tally.correct - tally.wrong - tally.skipped;
  return (
    <main className="card">
      <h1>Score {score(tally)}</h1>
      <p className="muted">{tally.correct} correct · {tally.wrong} wrong · {tally.skipped} skipped · {left} unanswered</p>
      {saveFile && <p className="muted">Stats file downloaded as {cleanName(fileName)}.txt (check your Downloads folder). <button className="link" onClick={() => downloadStats(store, fileName)}>Download again</button></p>}
      <div className="row"><button className="primary" onClick={() => start(cfg)}>Play again (new questions)</button><button onClick={() => setScreen({ name: 'setup' })}>Change format</button></div>
    </main>
  );
}

type SetupProps = { store: Store; saveFile: boolean; setSaveFile: (b: boolean) => void; fileName: string; setFileName: (s: string) => void; onImport: (f: { runs: RunStat[]; quits: number }) => void; onStart: (c: Config) => void };
function Setup({ store, saveFile, setSaveFile, fileName, setFileName, onImport, onStart }: SetupProps) {
  const [tab, setTab] = useState<'play' | 'stats'>('play'), [open, setOpen] = useState(false);
  const [c, setC] = useState<Config>(RECOMMENDED);
  const set = (p: Partial<Config>) => setC((o) => normalizeConfig({ ...o, ...p }));
  const chip = (on: boolean, label: string, fn: () => void, disabled = false) => <button key={label} className={'chip' + (on ? ' on' : '')} aria-pressed={on} disabled={disabled} onClick={fn}>{label}</button>;
  const mcq = c.answerMode.kind === 'mcq' ? c.answerMode.options : 0;
  return (
    <main className="card">
      <h1>80 in 8</h1>
      <div className="tabs" role="tablist">{(['play', 'stats'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'chip on' : ''} onClick={() => setTab(k)}>{k === 'play' ? 'Play' : 'Stats'}</button>)}</div>
      {tab === 'stats' ? <StatsTab store={store} fileName={fileName} onImport={onImport} /> : <>
      <label className="check"><input type="checkbox" checked={saveFile} onChange={(e) => setSaveFile(e.target.checked)} /><span>Save my results to a .txt file after each test<span className="muted"> (an encrypted file; load it in the Stats tab next time)</span></span></label>
      {saveFile && <label className="check">File name<input className="nameinput" value={fileName} maxLength={40} placeholder="80in8-stats" onChange={(e) => setFileName(e.target.value)} />.txt</label>}
      <section className="preset">
        <h2>Standard 80 in 8 <span className="tag">recommended settings</span></h2>
        <p className="muted">{describe(RECOMMENDED)} · +1 / −1, skips allowed · negative answers on</p>
        <button className="primary" onClick={() => onStart(RECOMMENDED)}>Start standard test</button>
      </section>
      <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide customise' : 'Customise'}</button>
      {open && <section className="custom">
        <label>Operations<div className="row">{OPS.map(([o, s]) => chip(c.ops.includes(o), s, () => set({ ops: toggle(c.ops, o) })))}</div></label>
        <label>Number types<div className="row">{TYPES.map(([t, s]) => chip(c.numTypes.includes(t), s, () => set({ numTypes: toggle(c.numTypes, t) })))}</div></label>
        <label>Digits per term<div className="row">{([1, 2, 3] as const).map((d) => chip(c.maxDigits === d, `up to ${d}`, () => set({ maxDigits: d })))}</div></label>
        {c.numTypes.includes('dec') && <label>Decimal places (max)<div className="row">{([2, 3, 4] as const).map((d) => chip(c.decimalPlaces === d, String(d), () => set({ decimalPlaces: d })))}</div></label>}
        <label>Negative answers<div className="row">{chip(c.allowNegatives, c.allowNegatives ? 'On (typed answers only)' : 'Off', () => set({ allowNegatives: !c.allowNegatives }))}</div></label>
        <label>Answer format<div className="row">
          {chip(c.answerMode.kind === 'typed', 'Typed', () => set({ answerMode: { kind: 'typed' } }))}
          {([3, 4, 5] as const).map((n) => chip(mcq === n, `${n} options`, () => set({ answerMode: { kind: 'mcq', options: n } }), c.allowNegatives))}
        </div></label>
        <label>Time: {c.minutes} min<input type="range" min={2} max={8} value={c.minutes} onChange={(e) => set({ minutes: +e.target.value })} /></label>
        <label>Questions: {c.questionCount}<input type="range" min={20} max={80} step={10} value={c.questionCount} onChange={(e) => set({ questionCount: +e.target.value })} /></label>
        <button className="primary" onClick={() => onStart(c)}>Start custom test</button>
      </section>}
      </>}
    </main>
  );
}

function StatsTab({ store, fileName, onImport }: { store: Store; fileName: string; onImport: (f: { runs: RunStat[]; quits: number }) => void }) {
  const [msg, setMsg] = useState(''), inp = useRef<HTMLInputElement>(null);
  const load = async (file?: File) => {
    if (!file) return;
    if (file.size > 5_000_000) return setMsg('That file is too big to be a stats file.');
    const f = parseStats(await file.text());
    if (!f) return setMsg("That isn't an 80in8 stats file.");
    onImport(f); setMsg(`Loaded ${f.runs.length} runs.`);
  };
  const sm = summarize(store), last = store.runs.slice(-10).reverse(), has = sm.count > 0 || sm.quits > 0;
  return (
    <section>
      <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }}>
        <p>{has ? 'Load another stats file' : 'No stats yet. Do you have a stats file from earlier runs?'}</p>
        <p className="muted">Drop the .txt file here or <button className="link" onClick={() => inp.current?.click()}>browse</button></p>
        <input ref={inp} type="file" accept=".txt,text/plain" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
        {msg && <p role="status">{msg}</p>}
      </div>
      {has && <>
        <div className="sum">
          <div>Completed<b>{sm.count}</b></div><div>Best standard<b>{sm.bestStandard ?? '–'}</b></div>
          <div>Avg (last 10)<b>{sm.avgLast10 === null ? '–' : sm.avgLast10.toFixed(1)}</b></div>
          <div>Accuracy<b>{sm.accuracy === null ? '–' : `${sm.accuracy.toFixed(0)}%`}</b></div><div>Quit midway<b>{sm.quits}</b></div>
        </div>
        {last.length > 0 && <table><thead><tr><th>When</th><th>Mode</th><th>Score</th><th>✓ / ✗ / skip</th></tr></thead>
          <tbody>{last.map((r) => <tr key={r.at}><td>{new Date(r.at).toLocaleString()}</td><td>{r.standard ? 'Standard' : 'Custom'}</td><td>{r.score}</td><td>{r.correct} / {r.wrong} / {r.skipped}</td></tr>)}</tbody></table>}
        {store.runs.length > 0 && <div className="row"><button onClick={() => downloadStats(store, fileName)}>Download stats file</button></div>}
      </>}
    </section>
  );
}

function Test({ cfg, qs, onFinish, onQuit, onRestart }: { cfg: Config; qs: Question[]; onFinish: (t: Tally) => void; onQuit: () => void; onRestart: () => void }) {
  const total = cfg.minutes * 60;
  const [i, setI] = useState(0), [t, setT] = useState<Tally>({ correct: 0, wrong: 0, skipped: 0 });
  const [left, setLeft] = useState(total), [val, setVal] = useState(''), [bad, setBad] = useState(false), [sure, setSure] = useState(false), [sel, setSel] = useState<number | null>(null);
  const end = useRef(Date.now() + total * 1000), latest = useRef(t); latest.current = t;
  useEffect(() => {
    const id = setInterval(() => { const r = Math.ceil((end.current - Date.now()) / 1000); setLeft(Math.max(r, 0)); if (r <= 0) { clearInterval(id); onFinish(latest.current); } }, 200);
    return () => clearInterval(id);
  }, []);
  const q = qs[i];
  const advance = (k: keyof Tally) => { const nt = { ...t, [k]: t[k] + 1 }; setT(nt); setVal(''); setSel(null); if (i + 1 >= qs.length) onFinish(nt); else setI(i + 1); };
  const submit = () => { if (!val.trim()) return advance('skipped'); const r = checkAnswer(q, val); if (r === 'invalid') { setBad(true); setTimeout(() => setBad(false), 300); return; } advance(r === 'correct' ? 'correct' : 'wrong'); };
  const pick = (n: number) => advance(n === q.correctIndex ? 'correct' : 'wrong');
  const enter = () => (q.options ? (sel === null ? advance('skipped') : pick(sel)) : submit());
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) enter(); } else if (e.key === 'Escape') advance('skipped'); else if (q.options && /^[1-5]$/.test(e.key) && +e.key <= q.options.length) setSel(+e.key - 1); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  return (
    <main className="card test">
      <div className="bar" aria-hidden><i style={{ width: `${(100 * (total - left)) / total}%` }} /></div>
      <div className="meta"><span>{mmss(left)}</span><span>{i + 1} / {qs.length}</span></div>
      <p className="question" aria-live="polite">{q.text}</p>
      {q.options
        ? <div className="opts">{q.options.map((o, n) => <button key={n} className={sel === n ? 'chip on' : ''} aria-pressed={sel === n} onClick={() => setSel(n)}><kbd>{n + 1}</kbd> {o}</button>)}</div>
        : <input key={q.id} className={bad ? 'bad' : ''} autoFocus autoComplete="off" spellCheck={false} placeholder="answer, e.g. -30, 0.5, 3/4" value={val} onChange={(e) => setVal(e.target.value)} />}
      <div className="row">
        <button onClick={() => advance('skipped')}>Skip <kbd>Esc</kbd></button>
        <button onClick={onRestart}>Restart</button>
        <button className={sure ? 'danger' : ''} onClick={() => (sure ? onQuit() : setSure(true))} onBlur={() => setSure(false)}>{sure ? 'Really quit?' : 'Quit'}</button>
      </div>
      <p className="muted">Enter submits · blank answer or no option chosen skips · Esc also skips</p>
    </main>
  );
}
