import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. DINO DASH RUNNER (Endless Side-Scrolling Jump & Duck Runner)
// ============================================================================
export const DinoDashRunner: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({ y: 195, vy: 0, grounded: true, obs: [] as { x: number; w: number; h: number }[], tick: 0, score: 0, over: false });

  const jump = useCallback(() => {
    const st = stRef.current;
    if (st.over) return;
    if (st.grounded) {
      st.vy = -10.8;
      st.grounded = false;
      soundFX.pop();
    }
  }, []);

  const start = () => {
    stRef.current = { y: 195, vy: 0, grounded: true, obs: [], tick: 0, score: 0, over: false };
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); running ? jump() : start(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, jump]);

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
          const spd = 5.0 + Math.min(5, st.tick / 450);
          if (!st.grounded) {
            st.vy += 0.56;
            st.y += st.vy;
            if (st.y >= 195) { st.y = 195; st.vy = 0; st.grounded = true; }
          }
          if (st.tick % Math.max(42, 74 - Math.floor(st.tick / 250)) === 0) {
            st.obs.push({ x: c.width + 20, w: 18 + Math.random() * 14, h: 28 + Math.random() * 20 });
          }
          if (st.tick % 4 === 0) { st.score++; setScore(st.score); }

          ctx.fillStyle = '#0B1220';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 225, c.width, 3);

          // Obstacles
          ctx.fillStyle = '#FB7185';
          st.obs = st.obs.filter((o) => {
            o.x -= spd;
            ctx.fillRect(o.x, 225 - o.h, o.w, o.h);
            if (o.x < 76 && o.x + o.w > 46 && st.y + 30 > 225 - o.h) {
              st.over = true;
              setRunning(false);
              soundFX.error();
              recordGameResult({ gameId: 'dino-dash-runner', mode: 'Endless Sprint', score: st.score, unit: 'm' });
            }
            return o.x + o.w > -10;
          });

          // Dino Runner
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(46, st.y, 28, 30);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(64, st.y + 6, 5, 5);
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Press Space / Tap to Jump</span>
        <span>Distance: <strong className="text-lime-400">{score}m</strong></span>
      </div>
      <div className="relative w-full">
        <canvas ref={canvasRef} width={460} height={250} onClick={() => (running ? jump() : start())} className="w-full rounded-xl border border-slate-800 cursor-pointer" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Run Distance: {score}m</div>}
            <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Dash Again' : 'Start Dino Dash'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. NEON JUMP PLATFORM (Vertical Auto-Bounce Sky Climber)
// ============================================================================
export const NeonJumpPlatform: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    x: 180, y: 260, vy: -9, left: false, right: false,
    plats: [] as { x: number; y: number; w: number; spring?: boolean }[],
    score: 0, over: false,
  });

  const start = () => {
    const plats = Array.from({ length: 9 }, (_, i) => ({
      x: i === 0 ? 140 : 24 + Math.random() * 250,
      y: 350 - i * 42,
      w: 72,
      spring: i > 2 && Math.random() < 0.2,
    }));
    stRef.current = { x: 175, y: 290, vy: -9.5, left: false, right: false, plats, score: 0, over: false };
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          if (st.left) st.x -= 5.2;
          if (st.right) st.x += 5.2;
          if (st.x < -12) st.x = c.width + 10;
          if (st.x > c.width + 12) st.x = -10;

          st.vy += 0.34;
          st.y += st.vy;

          if (st.vy > 0) {
            for (const p of st.plats) {
              if (st.x + 12 > p.x && st.x - 12 < p.x + p.w && st.y + 14 >= p.y && st.y + 14 <= p.y + 14) {
                st.vy = p.spring ? -13.5 : -9.4;
                soundFX.pop();
              }
            }
          }

          if (st.y < 150) {
            const dy = 150 - st.y;
            st.y = 150;
            st.score += Math.round(dy);
            setScore(st.score);
            st.plats.forEach((p) => { p.y += dy; });
            st.plats = st.plats.filter((p) => p.y < c.height + 20);
            while (st.plats.length < 9) {
              const topY = Math.min(...st.plats.map((p) => p.y));
              st.plats.push({ x: 20 + Math.random() * (c.width - 100), y: topY - (38 + Math.random() * 14), w: 70, spring: Math.random() < 0.2 });
            }
          }

          if (st.y > c.height + 24) {
            st.over = true;
            setRunning(false);
            soundFX.error();
            recordGameResult({ gameId: 'neon-jump-platform', mode: 'Sky Climb', score: st.score, unit: 'pts' });
          }

          ctx.fillStyle = '#070D1A';
          ctx.fillRect(0, 0, c.width, c.height);
          for (const p of st.plats) {
            ctx.fillStyle = p.spring ? '#FBBF24' : '#38BDF8';
            ctx.fillRect(p.x, p.y, p.w, 10);
          }
          ctx.fillStyle = '#A3E635';
          ctx.beginPath();
          ctx.arc(st.x, st.y, 12, 0, Math.PI * 2);
          ctx.fill();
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
        <span>Gold pads give mega-boost!</span>
        <span>Height: <strong className="text-lime-400">{score}</strong></span>
      </div>
      <div className="relative">
        <canvas ref={canvasRef} width={360} height={380} className="w-full max-w-[360px] rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Height Score: {score}</div>}
            <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">{score > 0 ? 'Climb Again' : 'Start Neon Jump'}</button>
          </div>
        )}
      </div>
      <div className="flex gap-3 w-full max-w-[360px]">
        <button onMouseDown={() => { stRef.current.left = true; }} onMouseUp={() => { stRef.current.left = false; }} onTouchStart={() => { stRef.current.left = true; }} onTouchEnd={() => { stRef.current.left = false; }} className="flex-1 py-3 rounded-xl bg-slate-800 text-white font-bold">◀ Left</button>
        <button onMouseDown={() => { stRef.current.right = true; }} onMouseUp={() => { stRef.current.right = false; }} onTouchStart={() => { stRef.current.right = true; }} onTouchEnd={() => { stRef.current.right = false; }} className="flex-1 py-3 rounded-xl bg-slate-800 text-white font-bold">Right ▶</button>
      </div>
    </div>
  );
};

// ============================================================================
// 3. FLAPPY GLIDER (One-Tap Gate Flyer)
// ============================================================================
export const FlappyGlider: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Classic Gates' | 'Breeze (Wider)'>('Classic Gates');
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({ y: 150, vy: 0, pipes: [] as { x: number; gapY: number; passed: boolean }[], tick: 0, score: 0, over: false });

  const flap = useCallback(() => {
    if (!stRef.current.over) {
      stRef.current.vy = -6.2;
      soundFX.pop();
    }
  }, []);

  const start = (m: 'Classic Gates' | 'Breeze (Wider)' = mode) => {
    setMode(m);
    stRef.current = { y: 150, vy: -4, pipes: [], tick: 0, score: 0, over: false };
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); running ? flap() : start(mode); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, flap, mode]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const gap = mode === 'Breeze (Wider)' ? 124 : 96;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          st.tick++;
          st.vy += 0.34;
          st.y += st.vy;
          if (st.tick % 85 === 0) st.pipes.push({ x: c.width + 20, gapY: 70 + Math.random() * 140, passed: false });

          ctx.fillStyle = '#0B1528';
          ctx.fillRect(0, 0, c.width, c.height);

          ctx.fillStyle = '#22C55E';
          st.pipes = st.pipes.filter((p) => {
            p.x -= 2.8;
            ctx.fillRect(p.x, 0, 38, p.gapY);
            ctx.fillRect(p.x, p.gapY + gap, 38, c.height - (p.gapY + gap));
            if (!p.passed && p.x + 38 < 90) {
              p.passed = true; st.score += 1; setScore(st.score); soundFX.success();
            }
            const hitX = 90 + 11 > p.x && 90 - 11 < p.x + 38;
            const hitY = st.y - 11 < p.gapY || st.y + 11 > p.gapY + gap;
            if (hitX && hitY) {
              st.over = true; setRunning(false); soundFX.error();
              recordGameResult({ gameId: 'flappy-glider', mode, score: st.score, unit: 'gates' });
            }
            return p.x > -45;
          });

          if (st.y < 10 || st.y > c.height - 10) {
            st.over = true; setRunning(false); soundFX.error();
            recordGameResult({ gameId: 'flappy-glider', mode, score: st.score, unit: 'gates' });
          }

          ctx.fillStyle = '#FACC15';
          ctx.beginPath(); ctx.arc(90, st.y, 12, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Classic Gates', 'Breeze (Wider)'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <span className="text-sm font-bold text-slate-300">Gates: <strong className="text-lime-400">{score}</strong></span>
      </div>
      <div className="relative w-full">
        <canvas ref={canvasRef} width={400} height={320} onClick={() => (running ? flap() : start(mode))} className="w-full rounded-xl border border-slate-800 cursor-pointer" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Gates Cleared: {score}</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">{score > 0 ? 'Fly Again' : 'Start Flappy Glider'}</button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. GRAVITY FLIP RUN (Floor/Ceiling Polarity Runner)
// ============================================================================
export const GravityFlipRun: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({ y: 204, grav: 1, spikes: [] as { x: number; top: boolean; w: number }[], tick: 0, score: 0, over: false });

  const flip = useCallback(() => {
    if (!stRef.current.over) {
      stRef.current.grav *= -1;
      soundFX.pop();
    }
  }, []);

  const start = () => {
    stRef.current = { y: 204, grav: 1, spikes: [], tick: 0, score: 0, over: false };
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); running ? flip() : start(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, flip]);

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
          const spd = 5.0 + Math.min(4.5, st.tick / 400);
          st.y = Math.max(30, Math.min(204, st.y + st.grav * 9.5));
          if (st.tick % 44 === 0) st.spikes.push({ x: c.width + 20, top: Math.random() > 0.5, w: 30 + Math.random() * 24 });
          if (st.tick % 4 === 0) { st.score++; setScore(st.score); }

          ctx.fillStyle = '#070D1A';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(0, 0, c.width, 28);
          ctx.fillRect(0, 232, c.width, 28);

          ctx.fillStyle = '#FB7185';
          st.spikes = st.spikes.filter((s) => {
            s.x -= spd;
            const sy = s.top ? 28 : 204;
            ctx.fillRect(s.x, sy, s.w, 28);
            if (s.x < 94 && s.x + s.w > 68 && Math.abs(st.y - sy) < 22) {
              st.over = true; setRunning(false); soundFX.error();
              recordGameResult({ gameId: 'gravity-flip-run', mode: 'Tunnel Run', score: st.score, unit: 'm' });
            }
            return s.x + s.w > -10;
          });

          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(68, st.y, 26, 26);
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Tap / Space to Invert Gravity</span>
        <span>Distance: <strong className="text-lime-400">{score}m</strong></span>
      </div>
      <div className="relative w-full">
        <canvas ref={canvasRef} width={460} height={260} onClick={() => (running ? flip() : start())} className="w-full rounded-xl border border-slate-800 cursor-pointer" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Run Distance: {score}m</div>}
            <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">{score > 0 ? 'Flip Again' : 'Start Gravity Flip'}</button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. SUMO TAP BATTLE (Local 2P Shared-Device / CPU Push-Out Arena)
// ============================================================================
export const SumoTapBattle: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'2 Players Local' | 'vs CPU (Normal)' | 'vs CPU (Beast)'>('2 Players Local');
  const [pos, setPos] = useState(50); // 0 = P2 wins, 100 = P1 wins
  const [p1Wins, setP1Wins] = useState(0);
  const [p2Wins, setP2Wins] = useState(0);
  const [roundWinner, setRoundWinner] = useState<string | null>(null);

  const push = useCallback((delta: number) => {
    if (roundWinner) return;
    setPos((prev) => {
      const next = Math.max(0, Math.min(100, prev + delta));
      if (next >= 96) {
        setRoundWinner('Player 1 Pushes Out!');
        setP1Wins((w) => {
          const nw = w + 1;
          recordGameResult({ gameId: 'sumo-tap-battle', mode, score: nw, unit: 'wins' });
          return nw;
        });
        soundFX.victory();
      } else if (next <= 4) {
        setRoundWinner(mode === '2 Players Local' ? 'Player 2 Pushes Out!' : 'CPU Pushes Out!');
        setP2Wins((w) => w + 1);
        soundFX.error();
      } else {
        soundFX.tick();
      }
      return next;
    });
  }, [roundWinner, mode, recordGameResult]);

  useEffect(() => {
    if (roundWinner || mode === '2 Players Local') return;
    const rate = mode === 'vs CPU (Beast)' ? 135 : 220;
    const iv = setInterval(() => push(-4.2), rate);
    return () => clearInterval(iv);
  }, [roundWinner, mode, push]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A') push(5.5);
      else if ((e.key === 'l' || e.key === 'L') && mode === '2 Players Local') push(-5.5);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [push, mode]);

  const nextRound = () => { setPos(50); setRoundWinner(null); soundFX.click(); };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['2 Players Local', 'vs CPU (Normal)', 'vs CPU (Beast)'] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setP1Wins(0); setP2Wins(0); nextRound(); }} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center justify-between w-full text-sm font-black">
        <span className="text-lime-400">P1 Wins: {p1Wins}</span>
        <span className="text-rose-400">{mode === '2 Players Local' ? 'P2' : 'CPU'} Wins: {p2Wins}</span>
      </div>

      {/* Sumo Ring Track */}
      <div className="relative w-full h-28 rounded-full bg-amber-950/50 border-4 border-amber-500/60 overflow-hidden flex items-center">
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/20" />
        <div className="absolute -translate-x-1/2 flex items-center gap-1 transition-all duration-75" style={{ left: `${pos}%` }}>
          <div className="w-14 h-14 rounded-full bg-lime-400 text-slate-950 font-black flex items-center justify-center shadow-lg">P1</div>
          <div className="w-14 h-14 rounded-full bg-rose-500 text-white font-black flex items-center justify-center shadow-lg">{mode === '2 Players Local' ? 'P2' : 'AI'}</div>
        </div>
      </div>

      {roundWinner ? (
        <button onClick={nextRound} className="px-6 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">{roundWinner} Next Bout</button>
      ) : (
        <div className="grid grid-cols-2 gap-3 w-full">
          <button onClick={() => push(5.5)} className="py-6 rounded-2xl bg-lime-400 active:scale-95 text-slate-950 font-black text-base">P1 PUSH! (A)</button>
          <button onClick={() => mode === '2 Players Local' && push(-5.5)} disabled={mode !== '2 Players Local'} className="py-6 rounded-2xl bg-rose-500 active:scale-95 disabled:opacity-50 text-white font-black text-base">
            {mode === '2 Players Local' ? 'P2 PUSH! (L)' : 'CPU AUTO-PUSH'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. QUICK DRAW DUEL (2P Local / CPU High-Noon Reaction Showdown)
// ============================================================================
export const QuickDrawDuel: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'2 Players Local' | 'vs Outlaw CPU'>('2 Players Local');
  const [phase, setPhase] = useState<'idle' | 'wait' | 'draw' | 'done'>('idle');
  const [msg, setMsg] = useState('Press Start Showdown, then wait for DRAW!');
  const [bestMs, setBestMs] = useState<number | null>(null);
  const drawAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const cpuRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (cpuRef.current) clearTimeout(cpuRef.current);
  };

  const startRound = (m = mode) => {
    clearTimers();
    setMode(m);
    setPhase('wait');
    setMsg('Steady... Do NOT press early!');
    const delay = 1400 + Math.random() * 2600;
    timerRef.current = window.setTimeout(() => {
      drawAtRef.current = performance.now();
      setPhase('draw');
      setMsg('DRAW! FIRE NOW!');
      soundFX.victory();
      if (m === 'vs Outlaw CPU') {
        cpuRef.current = window.setTimeout(() => {
          setPhase((cur) => {
            if (cur === 'draw') {
              setMsg('Outlaw CPU drew faster! Try again.');
              soundFX.error();
              return 'done';
            }
            return cur;
          });
        }, 280 + Math.random() * 180);
      }
    }, delay);
  };

  useEffect(() => () => clearTimers(), []);

  const trigger = useCallback((player: 1 | 2) => {
    if (phase === 'wait') {
      clearTimers();
      setPhase('done');
      setMsg(`FOUL! Player ${player} fired early Player ${player === 1 ? 2 : 1} wins!`);
      soundFX.error();
      return;
    }
    if (phase === 'draw') {
      clearTimers();
      const ms = Math.round(performance.now() - drawAtRef.current);
      setPhase('done');
      setMsg(`Player ${player} WINS in ${ms}ms!`);
      setBestMs((prev) => (prev === null ? ms : Math.min(prev, ms)));
      soundFX.success();
      if (player === 1) recordGameResult({ gameId: 'quick-draw-duel', mode, score: ms, unit: 'ms' });
    }
  }, [phase, mode, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'q' || e.key === 'Q') trigger(1);
      else if ((e.key === 'p' || e.key === 'P') && mode === '2 Players Local') trigger(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trigger, mode]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex gap-1.5">
        {(['2 Players Local', 'vs Outlaw CPU'] as const).map((m) => (
          <button key={m} onClick={() => { clearTimers(); setMode(m); setPhase('idle'); setMsg('Ready for the showdown!'); }} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className={`w-full p-8 rounded-2xl border-2 text-center transition-colors ${phase === 'draw' ? 'bg-lime-400/20 border-lime-400' : phase === 'wait' ? 'bg-amber-500/15 border-amber-400' : 'bg-slate-900 border-slate-800'}`}>
        <div className="text-2xl font-black text-white">{msg}</div>
        {bestMs !== null && <div className="text-xs text-slate-400 mt-2">Session Best Draw: {bestMs}ms</div>}
      </div>

      {phase === 'wait' || phase === 'draw' ? (
        <div className="grid grid-cols-2 gap-3 w-full">
          <button onClick={() => trigger(1)} className="py-7 rounded-2xl bg-lime-400 text-slate-950 font-black text-lg">P1 DRAW! (Q)</button>
          <button onClick={() => mode === '2 Players Local' && trigger(2)} disabled={mode !== '2 Players Local'} className="py-7 rounded-2xl bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-lg">
            {mode === '2 Players Local' ? 'P2 DRAW! (P)' : 'OUTLAW CPU'}
          </button>
        </div>
      ) : (
        <button onClick={() => startRound(mode)} className="px-7 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Start Showdown
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 7. DOTS & BOXES (4x4 Classic Grid Strategy vs AI / 2P Local)
// ============================================================================
export const DotsAndBoxes: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const N = 4; // 4x4 boxes => 5x5 dots
  const [mode, setMode] = useState<'4×4 vs AI' | '4×4 2 Players'>('4×4 vs AI');
  const [hLines, setHLines] = useState<boolean[][]>(() => Array.from({ length: N + 1 }, () => Array(N).fill(false)));
  const [vLines, setVLines] = useState<boolean[][]>(() => Array.from({ length: N }, () => Array(N + 1).fill(false)));
  const [boxes, setBoxes] = useState<number[][]>(() => Array.from({ length: N }, () => Array(N).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);

  const p1 = boxes.flat().filter((x) => x === 1).length;
  const p2 = boxes.flat().filter((x) => x === 2).length;
  const over = p1 + p2 === N * N;

  const reset = (m = mode) => {
    setMode(m);
    setHLines(Array.from({ length: N + 1 }, () => Array(N).fill(false)));
    setVLines(Array.from({ length: N }, () => Array(N + 1).fill(false)));
    setBoxes(Array.from({ length: N }, () => Array(N).fill(0)));
    setTurn(1);
    soundFX.click();
  };

  const claimEdge = useCallback((type: 'h' | 'v', r: number, c: number) => {
    if (over) return;
    if (type === 'h' && hLines[r][c]) return;
    if (type === 'v' && vLines[r][c]) return;

    const nh = hLines.map((row) => [...row]);
    const nv = vLines.map((row) => [...row]);
    if (type === 'h') nh[r][c] = true; else nv[r][c] = true;

    const nb = boxes.map((row) => [...row]);
    let scored = 0;
    for (let br = 0; br < N; br++) {
      for (let bc = 0; bc < N; bc++) {
        if (nb[br][bc] === 0 && nh[br][bc] && nh[br + 1][bc] && nv[br][bc] && nv[br][bc + 1]) {
          nb[br][bc] = turn;
          scored++;
        }
      }
    }
    setHLines(nh); setVLines(nv); setBoxes(nb);
    if (scored > 0) {
      soundFX.success();
      const totalFilled = nb.flat().filter((x) => x !== 0).length;
      if (totalFilled === N * N) {
        soundFX.victory();
        recordGameResult({ gameId: 'dots-and-boxes', mode, score: nb.flat().filter((x) => x === 1).length, unit: 'boxes' });
      }
    } else {
      soundFX.tick();
      setTurn(turn === 1 ? 2 : 1);
    }
  }, [over, hLines, vLines, boxes, turn, mode, recordGameResult]);

  useEffect(() => {
    if (over || turn !== 2 || mode !== '4×4 vs AI') return;
    const t = setTimeout(() => {
      const candidates: { type: 'h' | 'v'; r: number; c: number; completes: boolean }[] = [];
      for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) if (!hLines[r][c]) {
        const up = r > 0 && hLines[r - 1][c] && vLines[r - 1][c] && vLines[r - 1][c + 1];
        const dn = r < N && hLines[r + 1][c] && vLines[r][c] && vLines[r][c + 1];
        candidates.push({ type: 'h', r, c, completes: Boolean(up || dn) });
      }
      for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) if (!vLines[r][c]) {
        const lt = c > 0 && vLines[r][c - 1] && hLines[r][c - 1] && hLines[r + 1][c - 1];
        const rt = c < N && vLines[r][c + 1] && hLines[r][c] && hLines[r + 1][c];
        candidates.push({ type: 'v', r, c, completes: Boolean(lt || rt) });
      }
      const winMove = candidates.find((x) => x.completes) || candidates[Math.floor(Math.random() * candidates.length)];
      if (winMove) claimEdge(winMove.type, winMove.r, winMove.c);
    }, 320);
    return () => clearTimeout(t);
  }, [turn, over, mode, hLines, vLines, claimEdge]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['4×4 vs AI', '4×4 2 Players'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="flex items-center gap-5 text-sm font-black">
        <span className="text-lime-400">P1: {p1}</span>
        <span className="text-slate-300">{over ? (p1 > p2 ? 'P1 Wins!' : p2 > p1 ? 'P2/AI Wins!' : 'Draw!') : `Turn: ${turn === 1 ? 'P1' : mode === '4×4 vs AI' ? 'AI' : 'P2'}`}</span>
        <span className="text-sky-400">{mode === '4×4 vs AI' ? 'AI' : 'P2'}: {p2}</span>
      </div>

      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
        {Array.from({ length: N + 1 }).map((_, r) => (
          <div key={r}>
            {/* Dot + Horizontal edge row */}
            <div className="flex items-center">
              {Array.from({ length: N }).map((__, c) => (
                <React.Fragment key={c}>
                  <div className="w-3 h-3 rounded-full bg-slate-300 shrink-0" />
                  <button
                    type="button"
                    onClick={() => (mode === '4×4 2 Players' || turn === 1) && claimEdge('h', r, c)}
                    className={`w-12 h-3 rounded-full transition-colors ${hLines[r][c] ? 'bg-lime-400' : 'bg-slate-800 hover:bg-slate-600'}`}
                  />
                </React.Fragment>
              ))}
              <div className="w-3 h-3 rounded-full bg-slate-300 shrink-0" />
            </div>
            {/* Vertical edge + Box row */}
            {r < N && (
              <div className="flex items-center">
                {Array.from({ length: N }).map((__, c) => (
                  <React.Fragment key={c}>
                    <button
                      type="button"
                      onClick={() => (mode === '4×4 2 Players' || turn === 1) && claimEdge('v', r, c)}
                      className={`w-3 h-12 rounded-full transition-colors ${vLines[r][c] ? 'bg-lime-400' : 'bg-slate-800 hover:bg-slate-600'}`}
                    />
                    <div className={`w-12 h-12 rounded-md flex items-center justify-center font-black text-sm ${boxes[r][c] === 1 ? 'bg-lime-400/25 text-lime-300' : boxes[r][c] === 2 ? 'bg-sky-400/25 text-sky-300' : ''}`}>
                      {boxes[r][c] === 1 ? 'P1' : boxes[r][c] === 2 ? (mode === '4×4 vs AI' ? 'AI' : 'P2') : ''}
                    </div>
                  </React.Fragment>
                ))}
                <button
                  type="button"
                  onClick={() => (mode === '4×4 2 Players' || turn === 1) && claimEdge('v', r, N)}
                  className={`w-3 h-12 rounded-full transition-colors ${vLines[r][N] ? 'bg-lime-400' : 'bg-slate-800 hover:bg-slate-600'}`}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 8. MANCALA CLASSIC (Kalah 6-Pit Stone Sowing Board vs AI / 2P Local)
// ============================================================================
export const MancalaClassic: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'vs AI (Tactical)' | '2 Players Local'>('vs AI (Tactical)');
  // Pits 0..5 = P1, 6 = P1 Store, 7..12 = P2, 13 = P2 Store
  const [pits, setPits] = useState<number[]>(() => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [msg, setMsg] = useState('Player 1: pick a bottom pit to sow stones counter-clockwise.');
  const [over, setOver] = useState(false);

  const reset = (m = mode) => {
    setMode(m);
    setPits([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
    setTurn(1);
    setOver(false);
    setMsg('Player 1: pick a bottom pit to sow stones.');
    soundFX.click();
  };

  const sow = useCallback((pitIdx: number) => {
    if (over) return;
    if (turn === 1 && (pitIdx < 0 || pitIdx > 5)) return;
    if (turn === 2 && (pitIdx < 7 || pitIdx > 12)) return;
    if (pits[pitIdx] === 0) return;

    const next = [...pits];
    let stones = next[pitIdx];
    next[pitIdx] = 0;
    let cur = pitIdx;
    const skipStore = turn === 1 ? 13 : 6;

    while (stones > 0) {
      cur = (cur + 1) % 14;
      if (cur === skipStore) continue;
      next[cur] += 1;
      stones--;
    }

    const myStore = turn === 1 ? 6 : 13;
    const isMySide = turn === 1 ? cur >= 0 && cur <= 5 : cur >= 7 && cur <= 12;
    if (isMySide && next[cur] === 1) {
      const opp = 12 - cur;
      if (next[opp] > 0) {
        next[myStore] += next[opp] + 1;
        next[opp] = 0;
        next[cur] = 0;
        soundFX.success();
      }
    } else {
      soundFX.pop();
    }

    const p1Empty = next.slice(0, 6).every((v) => v === 0);
    const p2Empty = next.slice(7, 13).every((v) => v === 0);
    if (p1Empty || p2Empty) {
      for (let i = 0; i < 6; i++) { next[6] += next[i]; next[i] = 0; }
      for (let i = 7; i < 13; i++) { next[13] += next[i]; next[i] = 0; }
      setPits(next);
      setOver(true);
      soundFX.victory();
      setMsg(`Game Over! P1: ${next[6]} vs ${mode === '2 Players Local' ? 'P2' : 'AI'}: ${next[13]}`);
      recordGameResult({ gameId: 'mancala-classic', mode, score: next[6], unit: 'stones' });
      return;
    }

    setPits(next);
    if (cur === myStore) {
      setMsg(`Extra Turn for ${turn === 1 ? 'Player 1' : mode === '2 Players Local' ? 'Player 2' : 'AI'}!`);
    } else {
      const nt: 1 | 2 = turn === 1 ? 2 : 1;
      setTurn(nt);
      setMsg(`${nt === 1 ? 'Player 1' : mode === '2 Players Local' ? 'Player 2' : 'AI'}’s Turn`);
    }
  }, [over, turn, pits, mode, recordGameResult]);

  useEffect(() => {
    if (over || turn !== 2 || mode !== 'vs AI (Tactical)') return;
    const t = setTimeout(() => {
      const legal = [7, 8, 9, 10, 11, 12].filter((i) => pits[i] > 0);
      if (legal.length === 0) return;
      const freeTurn = legal.find((i) => i + pits[i] === 13);
      sow(freeTurn ?? legal[Math.floor(Math.random() * legal.length)]);
    }, 450);
    return () => clearTimeout(t);
  }, [turn, over, mode, pits, sow]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['vs AI (Tactical)', '2 Players Local'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="text-sm font-bold text-lime-300">{msg}</div>

      <div className="w-full p-3 sm:p-4 rounded-3xl bg-amber-950/60 border-2 border-amber-700/60 flex items-center gap-2 sm:gap-3">
        {/* P2 Store (index 13) */}
        <div className="w-14 sm:w-16 h-32 rounded-2xl bg-slate-950/80 border-2 border-sky-400/50 flex flex-col items-center justify-center shrink-0">
          <span className="text-[10px] font-bold text-sky-400">{mode === '2 Players Local' ? 'P2' : 'AI'}</span>
          <span className="text-2xl font-black text-white">{pits[13]}</span>
        </div>

        <div className="flex-1 space-y-2">
          {/* Top Row P2 (12 down to 7) */}
          <div className="grid grid-cols-6 gap-1.5">
            {[12, 11, 10, 9, 8, 7].map((idx) => (
              <button
                key={idx}
                disabled={turn !== 2 || mode !== '2 Players Local' || pits[idx] === 0}
                onClick={() => sow(idx)}
                className={`h-14 rounded-xl border font-black text-lg transition-all ${
                  turn === 2 && mode === '2 Players Local' && pits[idx] > 0
                    ? 'bg-sky-400/20 border-sky-400 text-white hover:bg-sky-400/35'
                    : 'bg-slate-900/80 border-slate-700 text-slate-300'
                }`}
              >
                {pits[idx]}
              </button>
            ))}
          </div>
          {/* Bottom Row P1 (0 to 5) */}
          <div className="grid grid-cols-6 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                disabled={turn !== 1 || pits[idx] === 0}
                onClick={() => sow(idx)}
                className={`h-14 rounded-xl border font-black text-lg transition-all ${
                  turn === 1 && pits[idx] > 0
                    ? 'bg-lime-400/20 border-lime-400 text-white hover:bg-lime-400/35'
                    : 'bg-slate-900/80 border-slate-700 text-slate-300'
                }`}
              >
                {pits[idx]}
              </button>
            ))}
          </div>
        </div>

        {/* P1 Store (index 6) */}
        <div className="w-14 sm:w-16 h-32 rounded-2xl bg-slate-950/80 border-2 border-lime-400/60 flex flex-col items-center justify-center shrink-0">
          <span className="text-[10px] font-bold text-lime-400">P1</span>
          <span className="text-2xl font-black text-white">{pits[6]}</span>
        </div>
      </div>

      {over && <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play Mancala Again</button>}
    </div>
  );
};
