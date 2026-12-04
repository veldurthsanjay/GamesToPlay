import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, ArrowLeft, ArrowRight, ArrowDown, RotateCw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. RETRO PONG (Classic Phosphor 1P / 2P First-to-7 Paddle Duel)
// ============================================================================
export const RetroPong: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'vs AI (Classic)' | 'vs AI (Turbo)' | '2 Players Local'>('vs AI (Classic)');
  const [s1, setS1] = useState(0);
  const [s2, setS2] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);

  const stRef = useRef({ y1: 115, y2: 115, bx: 210, by: 140, vx: 4, vy: 2.3, s1: 0, s2: 0, over: false, w: false, s: false, up: false, down: false });

  const reset = useCallback((m = mode) => {
    setMode(m);
    const spd = m === 'vs AI (Turbo)' ? 5.2 : 4.0;
    stRef.current = { y1: 115, y2: 115, bx: 210, by: 140, vx: spd, vy: 2.3, s1: 0, s2: 0, over: false, w: false, s: false, up: false, down: false };
    setS1(0); setS2(0); setWinner(null);
    soundFX.click();
  }, [mode]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W') stRef.current.w = true;
      if (e.key === 's' || e.key === 'S') stRef.current.s = true;
      if (e.key === 'ArrowUp') { e.preventDefault(); stRef.current.up = true; }
      if (e.key === 'ArrowDown') { e.preventDefault(); stRef.current.down = true; }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W') stRef.current.w = false;
      if (e.key === 's' || e.key === 'S') stRef.current.s = false;
      if (e.key === 'ArrowUp') stRef.current.up = false;
      if (e.key === 'ArrowDown') stRef.current.down = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          if (!st.over) {
            if (st.w) st.y1 = Math.max(6, st.y1 - 5.5);
            if (st.s) st.y1 = Math.min(c.height - 56, st.y1 + 5.5);
            if (mode === '2 Players Local') {
              if (st.up) st.y2 = Math.max(6, st.y2 - 5.5);
              if (st.down) st.y2 = Math.min(c.height - 56, st.y2 + 5.5);
            } else {
              const ai = mode === 'vs AI (Turbo)' ? 4.8 : 3.4;
              if (st.y2 + 25 < st.by - 6) st.y2 = Math.min(c.height - 56, st.y2 + ai);
              else if (st.y2 + 25 > st.by + 6) st.y2 = Math.max(6, st.y2 - ai);
            }
            st.bx += st.vx; st.by += st.vy;
            if (st.by <= 6 || st.by >= c.height - 6) { st.vy *= -1; soundFX.tick(); }
            if (st.bx <= 22 && st.by >= st.y1 && st.by <= st.y1 + 50 && st.vx < 0) {
              st.vx = Math.min(8.5, -st.vx * 1.06);
              st.vy = ((st.by - (st.y1 + 25)) / 25) * 4.8;
              soundFX.pop();
            }
            if (st.bx >= c.width - 22 && st.by >= st.y2 && st.by <= st.y2 + 50 && st.vx > 0) {
              st.vx = Math.max(-8.5, -st.vx * 1.06);
              st.vy = ((st.by - (st.y2 + 25)) / 25) * 4.8;
              soundFX.pop();
            }
            if (st.bx < 0) { st.s2++; setS2(st.s2); st.bx = 210; st.by = 140; st.vx = 4; soundFX.error(); }
            if (st.bx > c.width) { st.s1++; setS1(st.s1); st.bx = 210; st.by = 140; st.vx = -4; soundFX.success(); }
            if (st.s1 >= 7 || st.s2 >= 7) {
              st.over = true;
              setWinner(st.s1 >= 7 ? 'Player 1 Wins!' : mode === '2 Players Local' ? 'Player 2 Wins!' : 'CPU Wins!');
              soundFX.victory();
              recordGameResult({ gameId: 'retro-pong', mode, score: st.s1, unit: 'pts' });
            }
          }
          ctx.fillStyle = '#030712';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = 'rgba(163,230,53,0.25)';
          for (let y = 10; y < c.height; y += 20) ctx.fillRect(c.width / 2 - 2, y, 4, 10);
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(10, st.y1, 10, 50);
          ctx.fillRect(c.width - 20, st.y2, 10, 50);
          ctx.fillRect(st.bx - 5, st.by - 5, 10, 10);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['vs AI (Classic)', 'vs AI (Turbo)', '2 Players Local'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-base font-black text-lime-400">
          <span>{s1}</span><span className="text-slate-600">:</span><span>{s2}</span>
          <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Restart"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={420}
        height={280}
        onMouseMove={(e) => {
          if (mode === '2 Players Local') return;
          const r = e.currentTarget.getBoundingClientRect();
          stRef.current.y1 = Math.max(6, Math.min(224, ((e.clientY - r.top) / r.height) * 280 - 25));
        }}
        className="w-full rounded-xl border border-lime-400/30"
      />
      {winner && <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">{winner} Rematch</button>}
    </div>
  );
};

// ============================================================================
// 2. TETROMINO DROP (Classic 10x20 Falling Blocks)
// ============================================================================
const TETROS = [
  { m: [[1, 1, 1, 1]], c: '#38BDF8' },
  { m: [[1, 1], [1, 1]], c: '#FBBF24' },
  { m: [[0, 1, 0], [1, 1, 1]], c: '#A78BFA' },
  { m: [[1, 0, 0], [1, 1, 1]], c: '#FB923C' },
  { m: [[0, 0, 1], [1, 1, 1]], c: '#3B82F6' },
  { m: [[0, 1, 1], [1, 1, 0]], c: '#A3E635' },
  { m: [[1, 1, 0], [0, 1, 1]], c: '#FB7185' },
];

function rotateMat(m: number[][]): number[][] {
  return m[0].map((_, c) => m.map((row) => row[c]).reverse());
}

export const TetrominoDrop: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const ROWS = 18, COLS = 10;
  const [board, setBoard] = useState<(string | null)[][]>(() => Array.from({ length: ROWS }, () => Array(COLS).fill(null)));
  const [piece, setPiece] = useState(() => ({ m: TETROS[0].m, color: TETROS[0].c, r: 0, c: 3 }));
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [over, setOver] = useState(false);

  const collides = useCallback((b: (string | null)[][], m: number[][], r: number, c: number) => {
    for (let i = 0; i < m.length; i++) {
      for (let j = 0; j < m[i].length; j++) {
        if (!m[i][j]) continue;
        const nr = r + i, nc = c + j;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || b[nr][nc]) return true;
      }
    }
    return false;
  }, []);

  const reset = () => {
    const first = TETROS[Math.floor(Math.random() * TETROS.length)];
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(null)));
    setPiece({ m: first.m, color: first.c, r: 0, c: 3 });
    setScore(0);
    setLines(0);
    setOver(false);
    soundFX.click();
  };

  const lockAndSpawn = useCallback((curP: typeof piece, curB: (string | null)[][]) => {
    const colorBoard = curB.map((row) => [...row]);
    curP.m.forEach((row, i) => row.forEach((v, j) => {
      if (v && curP.r + i >= 0 && curP.r + i < ROWS) colorBoard[curP.r + i][curP.c + j] = curP.color;
    }));
    const kept = colorBoard.filter((row) => row.some((cell) => cell === null));
    const cleared = ROWS - kept.length;
    while (kept.length < ROWS) kept.unshift(Array(COLS).fill(null));
    const nextScore = score + cleared * 120 + (cleared === 4 ? 300 : 0) + 10;
    if (cleared > 0) { setLines((l) => l + cleared); soundFX.success(); } else soundFX.tick();
    setScore(nextScore);
    setBoard(kept);

    const nxt = TETROS[Math.floor(Math.random() * TETROS.length)];
    const spawned = { m: nxt.m, color: nxt.c, r: 0, c: 3 };
    if (collides(kept, spawned.m, spawned.r, spawned.c)) {
      setOver(true);
      soundFX.error();
      recordGameResult({ gameId: 'tetromino-drop', mode: 'Marathon', score: nextScore, unit: 'pts' });
    } else {
      setPiece(spawned);
    }
  }, [collides, score, recordGameResult]);

  const activeColor = piece.color;

  const move = useCallback((dr: number, dc: number) => {
    if (over) return;
    if (!collides(board, piece.m, piece.r + dr, piece.c + dc)) {
      setPiece((p) => ({ ...p, r: p.r + dr, c: p.c + dc }));
    } else if (dr === 1) {
      lockAndSpawn(piece, board);
    }
  }, [over, board, piece, collides, lockAndSpawn]);

  const rotate = useCallback(() => {
    if (over) return;
    const rm = rotateMat(piece.m);
    if (!collides(board, rm, piece.r, piece.c)) {
      setPiece((p) => ({ ...p, m: rm }));
      soundFX.tick();
    }
  }, [over, board, piece, collides]);

  useEffect(() => {
    if (over) return;
    const iv = setInterval(() => move(1, 0), Math.max(180, 520 - lines * 12));
    return () => clearInterval(iv);
  }, [over, move, lines]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(0, 1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.code === 'Space') { e.preventDefault(); rotate(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, rotate]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-sm mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Lines: <strong className="text-sky-400">{lines}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
        <button onClick={reset} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-10 gap-[2px] p-1.5 rounded-xl bg-slate-950 border border-slate-800 w-full max-w-[260px]">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const pr = r - piece.r, pc = c - piece.c;
            const isActive = pr >= 0 && pr < piece.m.length && pc >= 0 && pc < piece.m[0].length && piece.m[pr][pc] === 1;
            const fill = isActive ? activeColor : cell;
            return <div key={`${r}-${c}`} style={{ backgroundColor: fill || undefined }} className={`aspect-square rounded-[2px] ${!fill ? 'bg-slate-900' : ''}`} />;
          })
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 w-full max-w-[260px]">
        <button onClick={() => move(0, -1)} className="py-2.5 rounded-lg bg-slate-800 text-white flex justify-center"><ArrowLeft className="w-4 h-4" /></button>
        <button onClick={rotate} className="py-2.5 rounded-lg bg-lime-400 text-slate-950 flex justify-center"><RotateCw className="w-4 h-4" /></button>
        <button onClick={() => move(1, 0)} className="py-2.5 rounded-lg bg-slate-800 text-white flex justify-center"><ArrowDown className="w-4 h-4" /></button>
        <button onClick={() => move(0, 1)} className="py-2.5 rounded-lg bg-slate-800 text-white flex justify-center"><ArrowRight className="w-4 h-4" /></button>
      </div>

      {over && <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Topped Out ({score} pts) Play Again</button>}
    </div>
  );
};

// ============================================================================
// 3. SPACE INVADERS RETRO (Marching Alien Formation Arcade)
// ============================================================================
export const SpaceInvadersRetro: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    px: 200, left: false, right: false, dir: 1,
    aliens: [] as { x: number; y: number; alive: boolean }[],
    bullets: [] as { x: number; y: number }[],
    tick: 0, score: 0, over: false,
  });

  const makeAliens = () => {
    const list: { x: number; y: number; alive: boolean }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) list.push({ x: 46 + c * 42, y: 40 + r * 32, alive: true });
    }
    return list;
  };

  const fire = useCallback(() => {
    if (!stRef.current.over) {
      stRef.current.bullets.push({ x: stRef.current.px, y: 318 });
      soundFX.pop();
    }
  }, []);

  const start = () => {
    stRef.current = { px: 200, left: false, right: false, dir: 1, aliens: makeAliens(), bullets: [], tick: 0, score: 0, over: false };
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = true;
      if (e.code === 'Space') { e.preventDefault(); fire(); }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [fire]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          st.tick++;
          if (st.left) st.px = Math.max(20, st.px - 5);
          if (st.right) st.px = Math.min(c.width - 20, st.px + 5);
          if (st.tick % 20 === 0) st.bullets.push({ x: st.px, y: 318 });

          // Move alien wave
          const alive = st.aliens.filter((a) => a.alive);
          const edgeHit = alive.some((a) => (st.dir > 0 && a.x > c.width - 22) || (st.dir < 0 && a.x < 22));
          if (edgeHit) {
            st.dir *= -1;
            alive.forEach((a) => { a.y += 14; });
          } else {
            alive.forEach((a) => { a.x += st.dir * 0.9; });
          }

          ctx.fillStyle = '#030712';
          ctx.fillRect(0, 0, c.width, c.height);

          // Bullets
          ctx.fillStyle = '#A3E635';
          st.bullets = st.bullets.filter((b) => {
            b.y -= 7.5;
            for (const a of st.aliens) {
              if (a.alive && Math.abs(a.x - b.x) < 15 && Math.abs(a.y - b.y) < 12) {
                a.alive = false;
                st.score += 30;
                setScore(st.score);
                soundFX.success();
                return false;
              }
            }
            ctx.fillRect(b.x - 2, b.y - 6, 4, 10);
            return b.y > 0;
          });

          // Draw aliens
          ctx.fillStyle = '#38BDF8';
          for (const a of st.aliens) {
            if (!a.alive) continue;
            ctx.fillRect(a.x - 11, a.y - 8, 22, 14);
            if (a.y > 304) {
              st.over = true;
              setRunning(false);
              soundFX.error();
              recordGameResult({ gameId: 'space-invaders-retro', mode: 'Classic Waves', score: st.score, unit: 'pts' });
            }
          }
          if (st.aliens.every((a) => !a.alive)) {
            st.aliens = makeAliens();
            soundFX.victory();
          }

          // Cannon
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(st.px - 16, 326, 32, 12);
          ctx.fillRect(st.px - 4, 318, 8, 8);
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Classic Invader Waves</span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>
      <div className="relative w-full">
        <canvas ref={canvasRef} width={400} height={350} className="w-full rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Final Score: {score} pts</div>}
            <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Play Again' : 'Start Space Invaders'}
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 w-full">
        <button onMouseDown={() => { stRef.current.left = true; }} onMouseUp={() => { stRef.current.left = false; }} onTouchStart={() => { stRef.current.left = true; }} onTouchEnd={() => { stRef.current.left = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs">◀ Left</button>
        <button onClick={fire} className="py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs">FIRE</button>
        <button onMouseDown={() => { stRef.current.right = true; }} onMouseUp={() => { stRef.current.right = false; }} onTouchStart={() => { stRef.current.right = true; }} onTouchEnd={() => { stRef.current.right = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs">Right ▶</button>
      </div>
    </div>
  );
};

// ============================================================================
// 4. SIMON SAYS RETRO (4-Quadrant Audio-Visual Memory Toy)
// ============================================================================
const SIMON_PADS = [
  { id: 0, bg: 'bg-lime-500', lit: 'bg-lime-300 shadow-lg shadow-lime-300/60', label: 'Green' },
  { id: 1, bg: 'bg-rose-500', lit: 'bg-rose-300 shadow-lg shadow-rose-300/60', label: 'Red' },
  { id: 2, bg: 'bg-amber-500', lit: 'bg-amber-300 shadow-lg shadow-amber-300/60', label: 'Yellow' },
  { id: 3, bg: 'bg-sky-500', lit: 'bg-sky-300 shadow-lg shadow-sky-300/60', label: 'Blue' },
];

export const SimonSaysRetro: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [seq, setSeq] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'show' | 'input' | 'over'>('idle');
  const [round, setRound] = useState(0);

  const playSequence = useCallback((arr: number[]) => {
    setPhase('show');
    arr.forEach((pad, idx) => {
      setTimeout(() => {
        setLit(pad);
        soundFX.padNote(pad);
        setTimeout(() => setLit(null), 320);
      }, 520 * (idx + 1));
    });
    setTimeout(() => {
      setStep(0);
      setPhase('input');
    }, 520 * (arr.length + 1));
  }, []);

  const start = () => {
    const first = [Math.floor(Math.random() * 4)];
    setSeq(first);
    setRound(1);
    playSequence(first);
  };

  const press = (pad: number) => {
    if (phase !== 'input') return;
    setLit(pad);
    soundFX.padNote(pad);
    setTimeout(() => setLit(null), 180);

    if (pad !== seq[step]) {
      setPhase('over');
      soundFX.error();
      recordGameResult({ gameId: 'simon-says-retro', mode: 'Classic Tempo', score: Math.max(0, round - 1), unit: 'rounds' });
      return;
    }
    if (step + 1 >= seq.length) {
      const nextSeq = [...seq, Math.floor(Math.random() * 4)];
      setSeq(nextSeq);
      setRound(nextSeq.length);
      playSequence(nextSeq);
    } else {
      setStep(step + 1);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm mx-auto select-none">
      <div className="text-sm font-bold text-slate-300">
        Round: <strong className="text-lime-400 text-lg">{round}</strong> <span className="text-sky-400">{phase === 'show' ? 'Watch & Listen...' : phase === 'input' ? 'Your Turn!' : phase === 'over' ? 'Wrong Tone!' : 'Press Start'}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-[280px] aspect-square p-3 rounded-3xl bg-slate-900 border-4 border-slate-800">
        {SIMON_PADS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => press(p.id)}
            className={`rounded-2xl transition-all duration-100 ${lit === p.id ? p.lit : p.bg} ${phase === 'input' ? 'opacity-90 hover:opacity-100 active:scale-95' : 'opacity-75'}`}
            aria-label={p.label}
          />
        ))}
      </div>

      {(phase === 'idle' || phase === 'over') && (
        <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          {phase === 'over' ? `Completed ${Math.max(0, round - 1)} Rounds Play Again` : 'Start Simon Says'}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 5. GEM MATCH 3 (7x7 Swap-and-Cascade Match-3 Puzzle)
// ============================================================================
const GEMS = ['💎', '🍀', '🔥', '⭐', '🍇', '💠'];

function makeGemBoard(): number[][] {
  return Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => Math.floor(Math.random() * GEMS.length)));
}

function findMatches(b: number[][]): Set<string> {
  const m = new Set<string>();
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 5; c++) {
      if (b[r][c] === b[r][c + 1] && b[r][c] === b[r][c + 2]) {
        m.add(`${r}-${c}`); m.add(`${r}-${c + 1}`); m.add(`${r}-${c + 2}`);
      }
    }
  }
  for (let c = 0; c < 7; c++) {
    for (let r = 0; r < 5; r++) {
      if (b[r][c] === b[r + 1][c] && b[r][c] === b[r + 2][c]) {
        m.add(`${r}-${c}`); m.add(`${r + 1}-${c}`); m.add(`${r + 2}-${c}`);
      }
    }
  }
  return m;
}

function collapseBoard(b: number[][]): { board: number[][]; cleared: number } {
  let cur = b.map((r) => [...r]);
  let total = 0;
  for (let pass = 0; pass < 6; pass++) {
    const m = findMatches(cur);
    if (m.size === 0) break;
    total += m.size;
    m.forEach((k) => { const [r, c] = k.split('-').map(Number); cur[r][c] = -1; });
    for (let c = 0; c < 7; c++) {
      const col = cur.map((row) => row[c]).filter((v) => v !== -1);
      while (col.length < 7) col.unshift(Math.floor(Math.random() * GEMS.length));
      for (let r = 0; r < 7; r++) cur[r][c] = col[r];
    }
  }
  return { board: cur, cleared: total };
}

export const GemMatch3: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [board, setBoard] = useState<number[][]>(() => collapseBoard(makeGemBoard()).board);
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [movesLeft, setMovesLeft] = useState(25);
  const [score, setScore] = useState(0);

  const reset = () => {
    setBoard(collapseBoard(makeGemBoard()).board);
    setSel(null); setMovesLeft(25); setScore(0);
    soundFX.click();
  };

  const tap = (r: number, c: number) => {
    if (movesLeft <= 0) return;
    if (!sel) { setSel([r, c]); soundFX.tick(); return; }
    const [sr, sc] = sel;
    if (sr === r && sc === c) { setSel(null); return; }
    if (Math.abs(sr - r) + Math.abs(sc - c) !== 1) { setSel([r, c]); return; }

    const swapped = board.map((row) => [...row]);
    [swapped[sr][sc], swapped[r][c]] = [swapped[r][c], swapped[sr][sc]];
    const { board: resolved, cleared } = collapseBoard(swapped);
    setSel(null);

    if (cleared === 0) {
      soundFX.error();
      return;
    }
    const nextScore = score + cleared * 25;
    const nextMoves = movesLeft - 1;
    setBoard(resolved);
    setScore(nextScore);
    setMovesLeft(nextMoves);
    soundFX.success();
    if (nextMoves === 0) {
      soundFX.victory();
      recordGameResult({ gameId: 'gem-match-3', mode: '25 Moves', score: nextScore, unit: 'pts' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Moves Left: <strong className="text-white">{movesLeft}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
        <button onClick={reset} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 p-2.5 rounded-2xl bg-slate-900 border border-slate-800 w-full max-w-[350px] aspect-square">
        {board.map((row, r) =>
          row.map((gem, c) => {
            const isSel = sel?.[0] === r && sel?.[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => tap(r, c)}
                className={`rounded-xl text-xl flex items-center justify-center border transition-all ${
                  isSel ? 'bg-lime-400/25 border-lime-400 scale-105' : 'bg-slate-800/90 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {GEMS[gem]}
              </button>
            );
          })
        )}
      </div>

      {movesLeft === 0 && (
        <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Final Score: {score} pts Play Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 6. TILE MAHJONG PAIR (Classic Free-Edge Pair Matching Solitaire)
// ============================================================================
const MAHJONG_ICONS = ['🀄', '🎋', '🌸', '🐉', '🏮', '🌊', '🌙', '☀️', '🍀', '🔥', '⚡', '💎'];

interface MjTile { id: number; icon: string; row: number; col: number; cleared: boolean; }

function createMahjongBoard(rows = 4, cols = 6): MjTile[] {
  const total = rows * cols;
  const icons: string[] = [];
  for (let i = 0; i < total / 2; i++) {
    const ic = MAHJONG_ICONS[i % MAHJONG_ICONS.length];
    icons.push(ic, ic);
  }
  for (let i = icons.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [icons[i], icons[j]] = [icons[j], icons[i]];
  }
  const list: MjTile[] = [];
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) list.push({ id: k, icon: icons[k++], row: r, col: c, cleared: false });
  }
  return list;
}

export const TileMahjongPair: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [tiles, setTiles] = useState<MjTile[]>(() => createMahjongBoard(4, 6));
  const [selId, setSelId] = useState<number | null>(null);
  const [pairs, setPairs] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won]);

  const isFree = (t: MjTile) => {
    if (t.cleared) return false;
    const leftBlocked = tiles.some((o) => !o.cleared && o.row === t.row && o.col === t.col - 1);
    const rightBlocked = tiles.some((o) => !o.cleared && o.row === t.row && o.col === t.col + 1);
    return !leftBlocked || !rightBlocked;
  };

  const reset = () => {
    setTiles(createMahjongBoard(4, 6));
    setSelId(null); setPairs(0); setSeconds(0); setWon(false);
    soundFX.click();
  };

  const tap = (t: MjTile) => {
    if (won || !isFree(t)) { soundFX.error(); return; }
    if (selId === null) { setSelId(t.id); soundFX.tick(); return; }
    if (selId === t.id) { setSelId(null); return; }
    const first = tiles.find((x) => x.id === selId)!;
    if (first.icon === t.icon) {
      const next = tiles.map((x) => (x.id === first.id || x.id === t.id ? { ...x, cleared: true } : x));
      setTiles(next);
      setSelId(null);
      setPairs((p) => p + 1);
      if (next.every((x) => x.cleared)) {
        setWon(true);
        soundFX.victory();
        recordGameResult({ gameId: 'tile-mahjong-pair', mode: 'Classic Layout', score: Math.max(100, 1200 - seconds * 8), unit: 'pts', durationSec: seconds });
      } else {
        soundFX.success();
      }
    } else {
      soundFX.error();
      setSelId(null);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Pairs: <strong className="text-lime-400">{pairs}/12</strong></span>
        <span>Time: <strong className="text-white">{seconds}s</strong></span>
        <button onClick={reset} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Shuffle</button>
      </div>

      <div className="grid grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-900 border border-slate-800 w-full">
        {tiles.map((t) => {
          const free = isFree(t);
          return (
            <button
              key={t.id}
              type="button"
              disabled={t.cleared}
              onClick={() => tap(t)}
              className={`h-14 rounded-xl text-2xl flex items-center justify-center border-2 transition-all ${
                t.cleared
                  ? 'opacity-0 pointer-events-none'
                  : selId === t.id
                    ? 'bg-lime-400 border-white scale-105'
                    : free
                      ? 'bg-slate-800 border-slate-500 hover:border-lime-400'
                      : 'bg-slate-950 border-slate-800 opacity-50'
              }`}
            >
              {t.icon}
            </button>
          );
        })}
      </div>

      <div className="text-xs text-slate-400">Match identical tiles that have at least one open left or right edge.</div>
      {won && <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Board Cleared in {seconds}s! Play Again</button>}
    </div>
  );
};

// ============================================================================
// 7. NUMBER MERGE DROP (5-Column Powers-of-2 Drop & Chain Merge)
// ============================================================================
const MERGE_VALUES = [2, 4, 8, 16];

export const NumberMergeDrop: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [cols, setCols] = useState<number[][]>(() => [[], [], [], [], []]);
  const [nextNum, setNextNum] = useState(() => MERGE_VALUES[Math.floor(Math.random() * 3)]);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const reset = () => {
    setCols([[], [], [], [], []]);
    setNextNum(2);
    setScore(0);
    setOver(false);
    soundFX.click();
  };

  const dropIn = (colIdx: number) => {
    if (over) return;
    const next = cols.map((c) => [...c]);
    const col = next[colIdx];
    if (col.length >= 6 && col[col.length - 1] !== nextNum) {
      soundFX.error();
      return;
    }
    col.push(nextNum);
    let gained = 0;
    while (col.length >= 2 && col[col.length - 1] === col[col.length - 2]) {
      const merged = col.pop()! * 2;
      col[col.length - 1] = merged;
      gained += merged;
    }
    const newScore = score + gained;
    setCols(next);
    setScore(newScore);
    const upcoming = MERGE_VALUES[Math.floor(Math.random() * MERGE_VALUES.length)];
    setNextNum(upcoming);
    if (gained > 0) soundFX.success(); else soundFX.pop();

    const blocked = next.every((c) => c.length >= 6 && c[c.length - 1] !== upcoming);
    if (blocked) {
      setOver(true);
      soundFX.error();
      recordGameResult({ gameId: 'number-merge-drop', mode: '5-Column Endless', score: newScore, unit: 'pts' });
    }
  };

  const badgeColor = (n: number) =>
    n >= 256 ? 'bg-amber-400 text-slate-950' : n >= 64 ? 'bg-rose-500 text-white' : n >= 16 ? 'bg-violet-500 text-white' : n >= 8 ? 'bg-sky-400 text-slate-950' : 'bg-lime-400 text-slate-950';

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <div className="flex items-center gap-2">
          <span>Next Block:</span>
          <span className={`px-3 py-1 rounded-lg font-black ${badgeColor(nextNum)}`}>{nextNum}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
          <button onClick={reset} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 w-full">
        {cols.map((col, ci) => (
          <button
            key={ci}
            type="button"
            onClick={() => dropIn(ci)}
            className="h-72 rounded-2xl bg-slate-900 border border-slate-800 hover:border-lime-400/70 p-1.5 flex flex-col-reverse gap-1.5 items-stretch transition-colors"
          >
            {col.map((v, ri) => (
              <div key={ri} className={`h-10 rounded-lg font-black text-sm flex items-center justify-center ${badgeColor(v)}`}>
                {v}
              </div>
            ))}
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-400">Tap any column to drop the active block. Matching stacked blocks double automatically!</div>
      {over && <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Columns Full ({score} pts) Play Again</button>}
    </div>
  );
};

// ============================================================================
// 8. COLOR LINK DOTS (Connect Matching Dot Pairs on a 5x5 Non-Crossing Grid)
// ============================================================================
const LINK_LEVELS = [
  { size: 5, pairs: [
    { color: '#A3E635', a: [0, 0], b: [3, 1] },
    { color: '#38BDF8', a: [0, 2], b: [4, 0] },
    { color: '#FB7185', a: [0, 4], b: [4, 4] },
    { color: '#FBBF24', a: [2, 2], b: [4, 2] },
  ]},
  { size: 5, pairs: [
    { color: '#A3E635', a: [0, 0], b: [4, 1] },
    { color: '#38BDF8', a: [0, 4], b: [2, 1] },
    { color: '#FB7185', a: [1, 3], b: [4, 4] },
    { color: '#FBBF24', a: [2, 3], b: [4, 2] },
  ]},
  { size: 5, pairs: [
    { color: '#A3E635', a: [0, 1], b: [3, 3] },
    { color: '#38BDF8', a: [0, 4], b: [4, 0] },
    { color: '#FB7185', a: [1, 1], b: [4, 4] },
    { color: '#FBBF24', a: [2, 0], b: [3, 2] },
  ]},
];

export const ColorLinkDots: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [lvIdx, setLvIdx] = useState(0);
  const lv = LINK_LEVELS[lvIdx % LINK_LEVELS.length];
  const [paths, setPaths] = useState<Record<string, [number, number][]>>({});
  const [activeColor, setActiveColor] = useState<string | null>(null);
  const [completed, setCompleted] = useState(0);

  const load = (idx: number) => {
    setLvIdx(idx);
    setPaths({});
    setActiveColor(null);
    soundFX.click();
  };

  const getEndpoint = (r: number, c: number) =>
    lv.pairs.find((p) => (p.a[0] === r && p.a[1] === c) || (p.b[0] === r && p.b[1] === c));

  const getCellColor = (r: number, c: number) => {
    for (const [col, pts] of Object.entries(paths)) {
      if (pts.some(([pr, pc]) => pr === r && pc === c)) return col;
    }
    return null;
  };

  const isSolved = lv.pairs.every((p) => {
    const pts = paths[p.color] || [];
    if (pts.length < 2) return false;
    const first = pts[0], last = pts[pts.length - 1];
    return (
      (first[0] === p.a[0] && first[1] === p.a[1] && last[0] === p.b[0] && last[1] === p.b[1]) ||
      (first[0] === p.b[0] && first[1] === p.b[1] && last[0] === p.a[0] && last[1] === p.a[1])
    );
  });

  const tapCell = (r: number, c: number) => {
    const ep = getEndpoint(r, c);
    if (!activeColor) {
      if (ep) {
        setActiveColor(ep.color);
        setPaths((prev) => ({ ...prev, [ep.color]: [[r, c]] }));
        soundFX.tick();
      }
      return;
    }
    const curPath = paths[activeColor] || [];
    const last = curPath[curPath.length - 1];
    if (!last) return;
    if (Math.abs(last[0] - r) + Math.abs(last[1] - c) !== 1) {
      if (ep) {
        setActiveColor(ep.color);
        setPaths((prev) => ({ ...prev, [ep.color]: [[r, c]] }));
      }
      return;
    }
    if (ep && ep.color !== activeColor) { soundFX.error(); return; }
    const occupied = getCellColor(r, c);
    if (occupied && occupied !== activeColor) { soundFX.error(); return; }

    const nextPath: [number, number][] = [...curPath, [r, c]];
    const nextPaths = { ...paths, [activeColor]: nextPath };
    setPaths(nextPaths);
    soundFX.pop();

    if (ep && ep.color === activeColor && nextPath.length > 1) {
      setActiveColor(null);
      const nowAllDone = lv.pairs.every((p) => {
        const pts = nextPaths[p.color] || [];
        if (pts.length < 2) return false;
        const f = pts[0], l = pts[pts.length - 1];
        return (
          (f[0] === p.a[0] && f[1] === p.a[1] && l[0] === p.b[0] && l[1] === p.b[1]) ||
          (f[0] === p.b[0] && f[1] === p.b[1] && l[0] === p.a[0] && l[1] === p.a[1])
        );
      });
      if (nowAllDone) {
        const nc = completed + 1;
        setCompleted(nc);
        soundFX.victory();
        recordGameResult({ gameId: 'color-link-dots', mode: '10 Handcrafted Levels', score: nc, unit: 'levels' });
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Level <strong className="text-lime-400">{(lvIdx % LINK_LEVELS.length) + 1}</strong></span>
        <span>Active: <strong style={{ color: activeColor || '#94A3B8' }}>{activeColor ? 'Drawing' : 'Tap a Dot'}</strong></span>
        <button onClick={() => load(lvIdx)} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
      </div>

      <div className="grid grid-cols-5 gap-1.5 p-2.5 rounded-2xl bg-slate-900 border border-slate-800 w-full max-w-[320px] aspect-square">
        {Array.from({ length: 25 }).map((_, i) => {
          const r = Math.floor(i / 5), c = i % 5;
          const ep = getEndpoint(r, c);
          const pathCol = getCellColor(r, c);
          return (
            <button
              key={i}
              onClick={() => tapCell(r, c)}
              style={{ backgroundColor: pathCol ? `${pathCol}33` : undefined, borderColor: pathCol || undefined }}
              className="rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center transition-colors"
            >
              {ep ? (
                <div style={{ backgroundColor: ep.color }} className="w-7 h-7 rounded-full shadow ring-2 ring-white/40" />
              ) : pathCol ? (
                <div style={{ backgroundColor: pathCol }} className="w-3.5 h-3.5 rounded-full" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="text-xs text-slate-400 text-center">Tap a colored dot, then tap adjacent squares step-by-step to link it to its partner without crossing paths.</div>
      {isSolved && (
        <button onClick={() => load(lvIdx + 1)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          All Pairs Linked! Next Level →
        </button>
      )}
    </div>
  );
};
