import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. MATH SPRINT (60s Rapid Arithmetic & Mini Algebra)
// ============================================================================
function genMathQuestion(mode: 'Mixed 60s' | 'Multiply/Divide' | 'Algebra Quick') {
  if (mode === 'Algebra Quick') {
    const x = 2 + Math.floor(Math.random() * 14);
    const a = 2 + Math.floor(Math.random() * 7);
    const b = 1 + Math.floor(Math.random() * 15);
    const rhs = a * x + b;
    return { prompt: `${a}x + ${b} = ${rhs}  →  x = ?`, answer: x };
  }
  if (mode === 'Multiply/Divide') {
    if (Math.random() > 0.45) {
      const a = 3 + Math.floor(Math.random() * 12);
      const b = 3 + Math.floor(Math.random() * 12);
      return { prompt: `${a} × ${b}`, answer: a * b };
    }
    const b = 2 + Math.floor(Math.random() * 11);
    const ans = 2 + Math.floor(Math.random() * 12);
    return { prompt: `${b * ans} ÷ ${b}`, answer: ans };
  }
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const a = 4 + Math.floor(Math.random() * 24);
  const b = 2 + Math.floor(Math.random() * (op === '×' ? 11 : 22));
  if (op === '+') return { prompt: `${a} + ${b}`, answer: a + b };
  if (op === '-') return { prompt: `${Math.max(a, b)} − ${Math.min(a, b)}`, answer: Math.abs(a - b) };
  return { prompt: `${a % 13 + 2} × ${b}`, answer: (a % 13 + 2) * b };
}

function makeChoices(ans: number): number[] {
  const set = new Set<number>([ans]);
  while (set.size < 4) {
    const off = (Math.floor(Math.random() * 9) - 4) || 1;
    const cand = Math.max(0, ans + off * (ans > 40 ? 2 : 1));
    set.add(cand);
  }
  return [...set].sort(() => Math.random() - 0.5);
}

export const MathSprint: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Mixed 60s' | 'Multiply/Divide' | 'Algebra Quick'>('Mixed 60s');
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [q, setQ] = useState(() => genMathQuestion('Mixed 60s'));
  const [choices, setChoices] = useState<number[]>(() => makeChoices(q.answer));
  const scoreRef = useRef(0);

  const nextQ = useCallback((m = mode) => {
    const nq = genMathQuestion(m);
    setQ(nq);
    setChoices(makeChoices(nq.answer));
  }, [mode]);

  const start = (m = mode) => {
    setMode(m);
    setTimeLeft(60);
    setScore(0);
    scoreRef.current = 0;
    setStreak(0);
    nextQ(m);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundFX.victory();
          recordGameResult({ gameId: 'math-sprint', mode, score: scoreRef.current, unit: 'pts' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, mode, recordGameResult]);

  const pick = (val: number) => {
    if (!running) return;
    if (val === q.answer) {
      const nextStreak = streak + 1;
      scoreRef.current += 10 + Math.min(20, nextStreak * 2);
      setScore(scoreRef.current);
      setStreak(nextStreak);
      soundFX.success();
    } else {
      setStreak(0);
      soundFX.error();
    }
    nextQ(mode);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['Mixed 60s', 'Multiply/Divide', 'Algebra Quick'] as const).map((m) => (
          <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center gap-5 text-sm font-bold text-slate-300">
        <span>Time: <strong className={timeLeft <= 10 ? 'text-rose-400' : 'text-white'}>{timeLeft}s</strong></span>
        <span>Streak: <strong className="text-amber-400">{streak}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {running ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 text-center">
          <div className="text-3xl font-black text-white">{q.prompt}</div>
          <div className="grid grid-cols-2 gap-3">
            {choices.map((c) => (
              <button key={c} onClick={() => pick(c)} className="py-4 rounded-xl bg-slate-800 hover:bg-lime-400 hover:text-slate-950 border border-slate-700 text-xl font-extrabold text-white transition-colors">
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
          {score > 0 && <div className="text-2xl font-black text-lime-400">Sprint Score: {score} pts</div>}
          <button onClick={() => start(mode)} className="px-6 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
            {score > 0 ? 'Run Another 60s Sprint' : 'Start 60s Math Sprint'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. FRACTION MATCH (Visual Pies, Equivalent Fractions, Percentages)
// ============================================================================
const FRACTIONS = [
  { n: 1, d: 2, pct: '50%', equiv: '2/4' },
  { n: 1, d: 3, pct: '33.3%', equiv: '2/6' },
  { n: 2, d: 3, pct: '66.7%', equiv: '4/6' },
  { n: 1, d: 4, pct: '25%', equiv: '2/8' },
  { n: 3, d: 4, pct: '75%', equiv: '6/8' },
  { n: 1, d: 5, pct: '20%', equiv: '2/10' },
  { n: 2, d: 5, pct: '40%', equiv: '4/10' },
  { n: 3, d: 5, pct: '60%', equiv: '6/10' },
  { n: 4, d: 5, pct: '80%', equiv: '8/10' },
  { n: 3, d: 8, pct: '37.5%', equiv: '6/16' },
];

export const FractionMatch: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Visual Pies' | 'Equivalent Fractions' | 'Fractions & %'>('Visual Pies');
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const buildRound = (m: typeof mode) => {
    const target = FRACTIONS[Math.floor(Math.random() * FRACTIONS.length)];
    const pool = FRACTIONS.filter((f) => f !== target).sort(() => Math.random() - 0.5).slice(0, 3);
    const opts = [target, ...pool].sort(() => Math.random() - 0.5);
    return { target, opts, m };
  };

  const [cur, setCur] = useState(() => buildRound('Visual Pies'));

  const reset = (m: typeof mode = mode) => {
    setMode(m); setRound(1); setScore(0); setDone(false); setCur(buildRound(m));
    soundFX.click();
  };

  const answer = (opt: typeof FRACTIONS[number]) => {
    if (done) return;
    const correct = opt === cur.target;
    const nextScore = score + (correct ? 100 : 0);
    setScore(nextScore);
    if (correct) soundFX.success(); else soundFX.error();
    if (round >= 10) {
      setDone(true);
      soundFX.victory();
      recordGameResult({ gameId: 'fraction-match', mode, score: nextScore, unit: 'pts' });
    } else {
      setRound(round + 1);
      setCur(buildRound(mode));
    }
  };

  const pct = (cur.target.n / cur.target.d) * 100;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['Visual Pies', 'Equivalent Fractions', 'Fractions & %'] as const).map((m) => (
          <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center gap-5 text-sm font-bold text-slate-300">
        <span>Round: <strong className="text-white">{round}/10</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-5">
          {mode === 'Visual Pies' ? (
            <div
              className="w-32 h-32 rounded-full border-4 border-slate-700 shadow-lg"
              style={{ background: `conic-gradient(#A3E635 0% ${pct}%, #1E293B ${pct}% 100%)` }}
            />
          ) : (
            <div className="text-4xl font-black text-lime-400">{cur.target.n}/{cur.target.d}</div>
          )}
          <div className="text-xs text-slate-400 font-semibold">
            {mode === 'Visual Pies' ? 'Which fraction matches the shaded portion?' : mode === 'Equivalent Fractions' ? 'Pick the equivalent fraction:' : 'Pick the matching percentage:'}
          </div>
          <div className="grid grid-cols-2 gap-3 w-full">
            {cur.opts.map((o) => (
              <button key={`${o.n}/${o.d}`} onClick={() => answer(o)} className="py-3.5 rounded-xl bg-slate-800 hover:bg-lime-400 hover:text-slate-950 border border-slate-700 text-lg font-extrabold text-white transition-colors">
                {mode === 'Visual Pies' ? `${o.n}/${o.d}` : mode === 'Equivalent Fractions' ? o.equiv : o.pct}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button onClick={() => reset()} className="px-6 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Finished! Score: {score} / 1000 Play Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 3. PRIME HUNTER (Fast Prime vs Composite Number Classifier)
// ============================================================================
function isPrimeNum(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

function nextPrimeCand(max: number): number {
  if (Math.random() < 0.48) {
    // Pick an odd number for trickier judgment
    const odd = 3 + Math.floor(Math.random() * ((max - 3) / 2)) * 2;
    return odd;
  }
  return 2 + Math.floor(Math.random() * (max - 2));
}

export const PrimeHunter: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Up to 100' | 'Up to 300 (Hard)'>('Up to 100');
  const maxNum = mode === 'Up to 100' ? 100 : 300;
  const [num, setNum] = useState(() => nextPrimeCand(100));
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [feedback, setFeedback] = useState('Tap PRIME or COMPOSITE!');
  const [over, setOver] = useState(false);

  const reset = (m = mode) => {
    setMode(m);
    setNum(nextPrimeCand(m === 'Up to 100' ? 100 : 300));
    setScore(0);
    setLives(3);
    setFeedback('Tap PRIME or COMPOSITE!');
    setOver(false);
    soundFX.click();
  };

  const judge = (guessPrime: boolean) => {
    if (over) return;
    const truth = isPrimeNum(num);
    if (guessPrime === truth) {
      setScore((s) => s + 1);
      setFeedback(`Correct! ${num} is ${truth ? 'Prime' : 'Composite'}.`);
      soundFX.success();
    } else {
      const nl = lives - 1;
      setLives(nl);
      setFeedback(`Oops! ${num} is ${truth ? 'Prime' : 'Composite'}.`);
      soundFX.error();
      if (nl <= 0) {
        setOver(true);
        recordGameResult({ gameId: 'prime-hunter', mode, score, unit: 'pts' });
        return;
      }
    }
    setNum(nextPrimeCand(maxNum));
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Up to 100', 'Up to 300 (Hard)'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Lives: <strong className="text-rose-400">{'♥'.repeat(Math.max(0, lives))}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="w-full p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <div className="text-6xl font-black text-white">{num}</div>
        <div className="text-xs font-bold text-amber-300">{feedback}</div>
      </div>

      {!over ? (
        <div className="flex gap-3 w-full">
          <button onClick={() => judge(true)} className="flex-1 py-4 rounded-xl bg-lime-400 text-slate-950 font-black text-base">PRIME</button>
          <button onClick={() => judge(false)} className="flex-1 py-4 rounded-xl bg-sky-400 text-slate-950 font-black text-base">COMPOSITE</button>
        </div>
      ) : (
        <button onClick={() => reset()} className="px-6 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Run Ended {score} Correct! Hunt Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. EQUATION BUILDER (Target 24 & Dynamic Number Card Puzzles)
// ============================================================================
const EQ_PUZZLES = [
  { target: 24, nums: [3, 4, 2, 1], hint: '(4 + 2) × (3 + 1)' },
  { target: 24, nums: [6, 6, 2, 1], hint: '6 × (6 − 2) × 1' },
  { target: 24, nums: [8, 3, 2, 2], hint: '8 × 3 × (2 ÷ 2)' },
  { target: 24, nums: [9, 3, 2, 2], hint: '(9 + 3) × 2' },
  { target: 24, nums: [5, 5, 2, 2], hint: '5 × 5 − (2 ÷ 2)' },
  { target: 20, nums: [4, 4, 2, 2], hint: '4 × 4 + 2 + 2' },
  { target: 18, nums: [7, 2, 4, 1], hint: '(7 + 2) × (4 ÷ 2)' },
  { target: 30, nums: [6, 5, 3, 3], hint: '6 × 5 × (3 ÷ 3)' },
];

export const EquationBuilder: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [idx, setIdx] = useState(0);
  const puzzle = EQ_PUZZLES[idx % EQ_PUZZLES.length];
  const [tiles, setTiles] = useState<{ id: number; val: number }[]>(() => puzzle.nums.map((v, i) => ({ id: i, val: v })));
  const [selA, setSelA] = useState<number | null>(null);
  const [op, setOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [solved, setSolved] = useState(0);
  const [msg, setMsg] = useState('Pick a card, an operator, and a second card to combine them!');

  const load = (nextIdx: number) => {
    const p = EQ_PUZZLES[nextIdx % EQ_PUZZLES.length];
    setIdx(nextIdx);
    setTiles(p.nums.map((v, i) => ({ id: i, val: v })));
    setSelA(null);
    setMsg(`Combine all cards to hit Target ${p.target}!`);
    soundFX.click();
  };

  const tapCard = (tIdx: number) => {
    if (selA === null) { setSelA(tIdx); soundFX.tick(); return; }
    if (selA === tIdx) { setSelA(null); return; }
    const a = tiles[selA].val, b = tiles[tIdx].val;
    let res: number;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*') res = a * b;
    else {
      if (b === 0 || a % b !== 0) { setMsg('Division must produce a whole number!'); soundFX.error(); setSelA(null); return; }
      res = a / b;
    }
    const next = tiles.filter((_, i) => i !== selA && i !== tIdx).concat({ id: Date.now(), val: res });
    setTiles(next);
    setSelA(null);
    soundFX.pop();

    if (next.length === 1) {
      if (next[0].val === puzzle.target) {
        const nextSolved = solved + 1;
        setSolved(nextSolved);
        setMsg(`SOLVED! Made ${puzzle.target}!`);
        soundFX.victory();
        recordGameResult({ gameId: 'equation-builder', mode: 'Target 24 Classic', score: nextSolved, unit: 'solved' });
      } else {
        setMsg(`Got ${next[0].val} instead of ${puzzle.target}. Reset and try another order!`);
        soundFX.error();
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Target: <strong className="text-lime-400 text-xl">{puzzle.target}</strong></span>
        <span>Solved: <strong className="text-sky-400">{solved}</strong></span>
        <div className="flex gap-1.5">
          <button onClick={() => load(idx)} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
          <button onClick={() => load(idx + 1)} className="px-2.5 py-1 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs">Next →</button>
        </div>
      </div>

      <div className="flex justify-center gap-3 w-full py-2">
        {tiles.map((t, i) => (
          <button
            key={t.id}
            onClick={() => tapCard(i)}
            className={`w-16 h-20 rounded-xl font-black text-2xl border-2 transition-all ${
              selA === i ? 'bg-lime-400 text-slate-950 border-white scale-105' : 'bg-slate-800 text-white border-slate-700 hover:border-lime-400'
            }`}
          >
            {t.val}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {([['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']] as const).map(([val, label]) => (
          <button
            key={val}
            onClick={() => { setOp(val); soundFX.tick(); }}
            className={`w-12 h-12 rounded-xl font-black text-xl border ${op === val ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="text-xs font-bold text-amber-300 text-center">{msg}</div>
    </div>
  );
};

// ============================================================================
// 5. TIMES TABLES PRO (Multiplication Mastery Trainer 2–12)
// ============================================================================
export const TimesTablesPro: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Tables 2–5' | 'Tables 6–9' | 'Tables 2–12 Full'>('Tables 2–12 Full');
  const [round, setRound] = useState(1);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const makePair = (m: typeof mode) => {
    const min = m === 'Tables 6–9' ? 6 : 2;
    const max = m === 'Tables 2–5' ? 5 : m === 'Tables 6–9' ? 9 : 12;
    const a = min + Math.floor(Math.random() * (max - min + 1));
    const b = 2 + Math.floor(Math.random() * 11);
    return { a, b, opts: makeChoices(a * b) };
  };

  const [cur, setCur] = useState(() => makePair('Tables 2–12 Full'));

  const reset = (m: typeof mode = mode) => {
    setMode(m); setRound(1); setCorrect(0); setDone(false); setCur(makePair(m));
    soundFX.click();
  };

  const pick = (val: number) => {
    if (done) return;
    const ok = val === cur.a * cur.b;
    const nextCorrect = correct + (ok ? 1 : 0);
    setCorrect(nextCorrect);
    if (ok) soundFX.success(); else soundFX.error();
    if (round >= 15) {
      setDone(true);
      soundFX.victory();
      recordGameResult({ gameId: 'times-tables-pro', mode, score: nextCorrect * 10, unit: 'pts', accuracy: Math.round((nextCorrect / 15) * 100) });
    } else {
      setRound(round + 1);
      setCur(makePair(mode));
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['Tables 2–5', 'Tables 6–9', 'Tables 2–12 Full'] as const).map((m) => (
          <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center gap-5 text-sm font-bold text-slate-300">
        <span>Question: <strong className="text-white">{round}/15</strong></span>
        <span>Correct: <strong className="text-lime-400">{correct}</strong></span>
      </div>

      {!done ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 text-center">
          <div className="text-4xl font-black text-white">{cur.a} × {cur.b} = ?</div>
          <div className="grid grid-cols-2 gap-3">
            {cur.opts.map((o) => (
              <button key={o} onClick={() => pick(o)} className="py-4 rounded-xl bg-slate-800 hover:bg-lime-400 hover:text-slate-950 border border-slate-700 text-2xl font-extrabold text-white transition-colors">
                {o}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">{correct} / 15 Correct ({Math.round((correct / 15) * 100)}%)</div>
          <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Practice Again</button>
        </div>
      )}
    </div>
  );
};
