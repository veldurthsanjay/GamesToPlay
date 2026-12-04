import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. SPACE SHOOTER (Top-Down Galactic Wave Blaster)
// ============================================================================
export const SpaceShooter: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Standard Waves' | 'Ace Pilot'>('Standard Waves');
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(3);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    px: 200, left: false, right: false,
    bullets: [] as { x: number; y: number }[],
    enemies: [] as { x: number; y: number; vy: number; hp: number; color: string }[],
    tick: 0, score: 0, hp: 3, over: false,
  });

  const start = (m: 'Standard Waves' | 'Ace Pilot' = mode) => {
    setMode(m);
    stRef.current = { px: 200, left: false, right: false, bullets: [], enemies: [], tick: 0, score: 0, hp: 3, over: false };
    setScore(0);
    setHp(3);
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
          st.tick++;
          if (st.left) st.px = Math.max(20, st.px - 6);
          if (st.right) st.px = Math.min(c.width - 20, st.px + 6);
          if (st.tick % 11 === 0) st.bullets.push({ x: st.px, y: c.height - 46 });
          const spawnGap = mode === 'Ace Pilot' ? 24 : 34;
          if (st.tick % spawnGap === 0) {
            const heavy = Math.random() < 0.22;
            st.enemies.push({
              x: 24 + Math.random() * (c.width - 48),
              y: -20,
              vy: (mode === 'Ace Pilot' ? 2.8 : 2.0) + Math.random() * 1.4,
              hp: heavy ? 2 : 1,
              color: heavy ? '#FB7185' : '#38BDF8',
            });
          }

          ctx.fillStyle = '#040814';
          ctx.fillRect(0, 0, c.width, c.height);

          // Bullets
          ctx.fillStyle = '#A3E635';
          st.bullets = st.bullets.filter((b) => {
            b.y -= 9;
            ctx.fillRect(b.x - 2, b.y - 8, 4, 12);
            return b.y > -12;
          });

          // Enemies
          st.enemies = st.enemies.filter((e) => {
            e.y += e.vy;
            // Bullet collisions
            for (let i = st.bullets.length - 1; i >= 0; i--) {
              const b = st.bullets[i];
              if (Math.abs(b.x - e.x) < 18 && Math.abs(b.y - e.y) < 18) {
                st.bullets.splice(i, 1);
                e.hp -= 1;
                if (e.hp <= 0) {
                  st.score += 25;
                  setScore(st.score);
                  soundFX.pop();
                  return false;
                }
              }
            }
            // Ship or floor hit
            if (e.y > c.height - 22 || (Math.abs(e.x - st.px) < 22 && Math.abs(e.y - (c.height - 32)) < 22)) {
              st.hp -= 1;
              setHp(st.hp);
              soundFX.error();
              if (st.hp <= 0) {
                st.over = true;
                setRunning(false);
                recordGameResult({ gameId: 'space-shooter', mode, score: st.score, unit: 'pts' });
              }
              return false;
            }
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.moveTo(e.x, e.y + 14);
            ctx.lineTo(e.x - 14, e.y - 10);
            ctx.lineTo(e.x + 14, e.y - 10);
            ctx.closePath();
            ctx.fill();
            return true;
          });

          // Player starfighter
          ctx.fillStyle = '#A3E635';
          ctx.beginPath();
          ctx.moveTo(st.px, c.height - 46);
          ctx.lineTo(st.px - 16, c.height - 18);
          ctx.lineTo(st.px + 16, c.height - 18);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  const moveTo = (clientX: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    stRef.current.px = Math.max(20, Math.min(c.width - 20, ((clientX - rect.left) / rect.width) * c.width));
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Standard Waves', 'Ace Pilot'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Hull: <strong className="text-rose-400">{'♥'.repeat(Math.max(0, hp))}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={400}
          height={380}
          onMouseMove={(e) => running && moveTo(e.clientX)}
          onTouchMove={(e) => { if (running && e.touches[0]) moveTo(e.touches[0].clientX); }}
          className="w-full max-w-[400px] rounded-xl border border-slate-800 touch-none"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Mission Score: {score} pts</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Launch Again' : 'Start Space Shooter'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. ASTEROID BLASTER (360-Degree Vector Space Rock Splitter)
// ============================================================================
export const AsteroidBlaster: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    x: 210, y: 170, angle: -Math.PI / 2, vx: 0, vy: 0,
    left: false, right: false, thrust: false,
    bullets: [] as { x: number; y: number; vx: number; vy: number; life: number }[],
    rocks: [] as { x: number; y: number; vx: number; vy: number; r: number }[],
    score: 0, over: false,
  });

  const spawnWave = (count: number) => {
    const rocks: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    for (let i = 0; i < count; i++) {
      const edge = Math.random() > 0.5;
      rocks.push({
        x: edge ? Math.random() * 420 : (Math.random() > 0.5 ? 10 : 410),
        y: edge ? (Math.random() > 0.5 ? 10 : 330) : Math.random() * 340,
        vx: (Math.random() - 0.5) * 2.6,
        vy: (Math.random() - 0.5) * 2.6,
        r: 24,
      });
    }
    stRef.current.rocks = rocks;
  };

  const fire = useCallback(() => {
    const st = stRef.current;
    if (st.over) return;
    st.bullets.push({
      x: st.x + Math.cos(st.angle) * 14,
      y: st.y + Math.sin(st.angle) * 14,
      vx: Math.cos(st.angle) * 7.5,
      vy: Math.sin(st.angle) * 7.5,
      life: 45,
    });
    soundFX.pop();
  }, []);

  const start = () => {
    stRef.current = { x: 210, y: 170, angle: -Math.PI / 2, vx: 0, vy: 0, left: false, right: false, thrust: false, bullets: [], rocks: [], score: 0, over: false };
    spawnWave(5);
    setScore(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w') stRef.current.thrust = true;
      if (e.code === 'Space') { e.preventDefault(); fire(); }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w') stRef.current.thrust = false;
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
          if (st.left) st.angle -= 0.08;
          if (st.right) st.angle += 0.08;
          if (st.thrust) {
            st.vx += Math.cos(st.angle) * 0.16;
            st.vy += Math.sin(st.angle) * 0.16;
          }
          st.vx *= 0.985; st.vy *= 0.985;
          st.x = (st.x + st.vx + c.width) % c.width;
          st.y = (st.y + st.vy + c.height) % c.height;

          ctx.fillStyle = '#040814';
          ctx.fillRect(0, 0, c.width, c.height);

          // Bullets
          ctx.fillStyle = '#A3E635';
          st.bullets = st.bullets.filter((b) => {
            b.x = (b.x + b.vx + c.width) % c.width;
            b.y = (b.y + b.vy + c.height) % c.height;
            b.life--;
            ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2); ctx.fill();
            return b.life > 0;
          });

          // Rocks
          const nextRocks: typeof st.rocks = [];
          for (const r of st.rocks) {
            r.x = (r.x + r.vx + c.width) % c.width;
            r.y = (r.y + r.vy + c.height) % c.height;
            let destroyed = false;
            for (let i = st.bullets.length - 1; i >= 0; i--) {
              if (Math.hypot(st.bullets[i].x - r.x, st.bullets[i].y - r.y) < r.r) {
                st.bullets.splice(i, 1);
                destroyed = true;
                st.score += r.r > 18 ? 30 : 60;
                setScore(st.score);
                soundFX.success();
                if (r.r > 14) {
                  nextRocks.push({ x: r.x, y: r.y, vx: r.vx + 1.1, vy: -r.vy - 0.7, r: r.r * 0.58 });
                  nextRocks.push({ x: r.x, y: r.y, vx: -r.vx - 0.9, vy: r.vy + 1.0, r: r.r * 0.58 });
                }
                break;
              }
            }
            if (!destroyed) {
              if (Math.hypot(r.x - st.x, r.y - st.y) < r.r + 9) {
                st.over = true;
                setRunning(false);
                soundFX.error();
                recordGameResult({ gameId: 'asteroid-blaster', mode: 'Classic Vector', score: st.score, unit: 'pts' });
              }
              ctx.strokeStyle = '#94A3B8';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
              ctx.stroke();
              nextRocks.push(r);
            }
          }
          st.rocks = nextRocks;
          if (st.rocks.length === 0) spawnWave(6);

          // Ship
          ctx.save();
          ctx.translate(st.x, st.y);
          ctx.rotate(st.angle);
          ctx.strokeStyle = '#A3E635';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath();
          ctx.stroke();
          ctx.restore();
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
        <span>Classic Vector Mode</span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>
      <div className="relative w-full">
        <canvas ref={canvasRef} width={420} height={340} className="w-full rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Final Score: {score} pts</div>}
            <button onClick={start} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Play Again' : 'Launch Asteroid Blaster'}
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-4 gap-2 w-full">
        <button onMouseDown={() => { stRef.current.left = true; }} onMouseUp={() => { stRef.current.left = false; }} onTouchStart={() => { stRef.current.left = true; }} onTouchEnd={() => { stRef.current.left = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs">↺ Left</button>
        <button onMouseDown={() => { stRef.current.right = true; }} onMouseUp={() => { stRef.current.right = false; }} onTouchStart={() => { stRef.current.right = true; }} onTouchEnd={() => { stRef.current.right = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs">Right ↻</button>
        <button onMouseDown={() => { stRef.current.thrust = true; }} onMouseUp={() => { stRef.current.thrust = false; }} onTouchStart={() => { stRef.current.thrust = true; }} onTouchEnd={() => { stRef.current.thrust = false; }} className="py-2.5 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs">▲ Thrust</button>
        <button onClick={fire} className="py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs">FIRE</button>
      </div>
    </div>
  );
};

// ============================================================================
// 3. DUNGEON DASH (Turn-Based Tile Roguelike Adventure)
// ============================================================================
export const DungeonDash: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const SIZE = 9;
  const buildFloor = (fl: number) => {
    const walls = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const r = 1 + Math.floor(Math.random() * (SIZE - 2));
      const c = 1 + Math.floor(Math.random() * (SIZE - 2));
      if (!(r === 0 && c === 0) && !(r === SIZE - 1 && c === SIZE - 1)) walls.add(`${r}-${c}`);
    }
    const gems: [number, number][] = [];
    const guards: [number, number][] = [];
    while (gems.length < 4) {
      const r = Math.floor(Math.random() * SIZE), c = Math.floor(Math.random() * SIZE);
      if ((r === 0 && c === 0) || (r === SIZE - 1 && c === SIZE - 1) || walls.has(`${r}-${c}`)) continue;
      if (!gems.some(([gr, gc]) => gr === r && gc === c)) gems.push([r, c]);
    }
    const gCount = Math.min(4, 1 + Math.floor(fl / 2));
    while (guards.length < gCount) {
      const r = 2 + Math.floor(Math.random() * (SIZE - 2)), c = 2 + Math.floor(Math.random() * (SIZE - 2));
      if (walls.has(`${r}-${c}`) || (r === SIZE - 1 && c === SIZE - 1)) continue;
      guards.push([r, c]);
    }
    return { walls, gems, guards, player: [0, 0] as [number, number] };
  };

  const [floor, setFloor] = useState(1);
  const [hp, setHp] = useState(3);
  const [gold, setGold] = useState(0);
  const [over, setOver] = useState(false);
  const [state, setState] = useState(() => buildFloor(1));

  const reset = () => {
    setFloor(1); setHp(3); setGold(0); setOver(false);
    setState(buildFloor(1));
    soundFX.click();
  };

  const step = useCallback((dr: number, dc: number) => {
    if (over) return;
    const [pr, pc] = state.player;
    const nr = pr + dr, nc = pc + dc;
    if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || state.walls.has(`${nr}-${nc}`)) return;

    let nextGold = gold;
    const remGems = state.gems.filter(([gr, gc]) => {
      if (gr === nr && gc === nc) { nextGold += 50; soundFX.pop(); return false; }
      return true;
    });

    if (nr === SIZE - 1 && nc === SIZE - 1) {
      const nextFloor = floor + 1;
      setFloor(nextFloor);
      setGold(nextGold + 100);
      setState(buildFloor(nextFloor));
      soundFX.victory();
      return;
    }

    // Move guards one step toward player
    let nextHp = hp;
    const movedGuards = state.guards.map(([gr, gc]): [number, number] => {
      const stepR = gr < nr ? 1 : gr > nr ? -1 : 0;
      const stepC = gc < nc ? 1 : gc > nc ? -1 : 0;
      const cand: [number, number] = Math.random() > 0.5 && stepR !== 0 ? [gr + stepR, gc] : [gr, gc + stepC];
      const finalPos: [number, number] = state.walls.has(`${cand[0]}-${cand[1]}`) ? [gr, gc] : cand;
      if (finalPos[0] === nr && finalPos[1] === nc) {
        nextHp -= 1;
        soundFX.error();
      }
      return finalPos;
    });

    setGold(nextGold);
    setHp(nextHp);
    setState({ ...state, player: [nr, nc], gems: remGems, guards: movedGuards });
    if (nextHp <= 0) {
      setOver(true);
      recordGameResult({ gameId: 'dungeon-dash', mode: 'Endless Floors', score: floor, unit: 'floors' });
    } else {
      soundFX.tick();
    }
  }, [over, state, gold, floor, hp, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); step(-1, 0); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); step(1, 0); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); step(0, -1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); step(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Floor: <strong className="text-lime-400">{floor}</strong></span>
        <span>Gold: <strong className="text-amber-400">{gold}</strong></span>
        <span>HP: <strong className="text-rose-400">{'♥'.repeat(Math.max(0, hp))}</strong></span>
        <button onClick={reset} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Restart"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-9 gap-1 p-2 rounded-xl bg-slate-950 border border-slate-800 w-full max-w-[350px] aspect-square">
        {Array.from({ length: SIZE * SIZE }).map((_, idx) => {
          const r = Math.floor(idx / SIZE), c = idx % SIZE;
          const isPlayer = state.player[0] === r && state.player[1] === c;
          const isWall = state.walls.has(`${r}-${c}`);
          const isGem = state.gems.some(([gr, gc]) => gr === r && gc === c);
          const isGuard = state.guards.some(([gr, gc]) => gr === r && gc === c);
          const isExit = r === SIZE - 1 && c === SIZE - 1;
          return (
            <div key={idx} className={`rounded flex items-center justify-center text-sm font-black ${isWall ? 'bg-slate-700' : isExit ? 'bg-lime-400/30 border border-lime-400' : 'bg-slate-900'}`}>
              {isPlayer ? '🧙' : isGuard ? '👾' : isGem ? '💎' : isExit ? '🚪' : ''}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button onClick={() => step(-1, 0)} className="h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"><ArrowUp className="w-5 h-5" /></button>
        <div />
        <button onClick={() => step(0, -1)} className="h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <button onClick={() => step(1, 0)} className="h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"><ArrowDown className="w-5 h-5" /></button>
        <button onClick={() => step(0, 1)} className="h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"><ArrowRight className="w-5 h-5" /></button>
      </div>

      {over && (
        <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Defeated on Floor {floor} Delve Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. ARCHERY RANGE (10-Arrow Precision Bullseye with Wind & Sway)
// ============================================================================
export const ArcheryRange: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'10-Arrow Match' | 'Moving Target'>('10-Arrow Match');
  const [arrows, setArrows] = useState(10);
  const [score, setScore] = useState(0);
  const [wind, setWind] = useState(() => Math.floor(Math.random() * 9) - 4);
  const [targetX, setTargetX] = useState(50);
  const [aimX, setAimX] = useState(50);
  const [aimY, setAimY] = useState(50);
  const [lastShot, setLastShot] = useState<{ x: number; y: number; pts: number } | null>(null);

  const dirRef = useRef(1);
  const tRef = useRef(50);

  const reset = (m = mode) => {
    setMode(m);
    setArrows(10);
    setScore(0);
    setWind(Math.floor(Math.random() * 9) - 4);
    setLastShot(null);
    soundFX.click();
  };

  useEffect(() => {
    if (mode !== 'Moving Target' || arrows <= 0) return;
    let raf = 0;
    const step = () => {
      tRef.current += 0.65 * dirRef.current;
      if (tRef.current > 75) { tRef.current = 75; dirRef.current = -1; }
      if (tRef.current < 25) { tRef.current = 25; dirRef.current = 1; }
      setTargetX(tRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [mode, arrows]);

  const releaseArrow = () => {
    if (arrows <= 0) return;
    const hitX = aimX + wind * 2.4 + (Math.random() - 0.5) * 3;
    const hitY = aimY + (Math.random() - 0.5) * 3;
    const dist = Math.hypot(hitX - targetX, hitY - 50);
    const pts = dist <= 6 ? 10 : dist <= 13 ? 8 : dist <= 20 ? 6 : dist <= 28 ? 4 : dist <= 36 ? 2 : 0;
    const nextScore = score + pts;
    const nextArrows = arrows - 1;
    setScore(nextScore);
    setArrows(nextArrows);
    setLastShot({ x: hitX, y: hitY, pts });
    setWind(Math.floor(Math.random() * 9) - 4);
    if (pts >= 8) soundFX.victory();
    else if (pts > 0) soundFX.pop();
    else soundFX.error();
    if (nextArrows === 0) {
      recordGameResult({ gameId: 'archery-range', mode, score: nextScore, unit: 'pts' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['10-Arrow Match', 'Moving Target'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Arrows: <strong className="text-white">{arrows}</strong></span>
          <span>Wind: <strong className="text-sky-400">{wind > 0 ? `→ ${wind}` : wind < 0 ? `← ${Math.abs(wind)}` : '0'}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setAimX(((e.clientX - r.left) / r.width) * 100);
          setAimY(((e.clientY - r.top) / r.height) * 100);
        }}
        onClick={releaseArrow}
        className="relative w-full h-72 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden cursor-crosshair"
      >
        {/* Target Rings */}
        <div className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-200 w-44 h-44 flex items-center justify-center" style={{ left: `${targetX}%`, top: '50%' }}>
          <div className="w-32 h-32 rounded-full bg-sky-500 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-rose-500 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-amber-300" />
            </div>
          </div>
        </div>
        {/* Crosshair */}
        <div className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-lime-400 pointer-events-none" style={{ left: `${aimX}%`, top: `${aimY}%` }} />
        {/* Last arrow */}
        {lastShot && (
          <div className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-lime-300 ring-2 ring-slate-950" style={{ left: `${lastShot.x}%`, top: `${lastShot.y}%` }} />
        )}
      </div>

      <div className="text-sm font-bold text-lime-300">
        {lastShot ? `Last Arrow: +${lastShot.pts} pts ${lastShot.pts === 10 ? '(BULLSEYE!)' : ''}` : 'Aim opposite the wind direction and click/tap to loose your arrow.'}
      </div>
      {arrows === 0 && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Final Score: {score} / 100 Shoot Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 5. LASER DEFENSE (360-Degree Core Turret vs Incoming Drone Swarms)
// ============================================================================
export const LaserDefense: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Normal' | 'Swarm Overdrive'>('Normal');
  const [score, setScore] = useState(0);
  const [shield, setShield] = useState(5);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    angle: 0,
    lasers: [] as { x: number; y: number; vx: number; vy: number }[],
    drones: [] as { x: number; y: number; vx: number; vy: number }[],
    score: 0, shield: 5, tick: 0, over: false,
  });

  const start = (m: 'Normal' | 'Swarm Overdrive' = mode) => {
    setMode(m);
    stRef.current = { angle: 0, lasers: [], drones: [], score: 0, shield: 5, tick: 0, over: false };
    setScore(0);
    setShield(5);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const cx = c.width / 2, cy = c.height / 2;
          st.tick++;
          if (st.tick % 9 === 0) {
            st.lasers.push({ x: cx + Math.cos(st.angle) * 20, y: cy + Math.sin(st.angle) * 20, vx: Math.cos(st.angle) * 8, vy: Math.sin(st.angle) * 8 });
          }
          const rate = mode === 'Swarm Overdrive' ? 24 : 36;
          if (st.tick % rate === 0) {
            const a = Math.random() * Math.PI * 2;
            const dist = 220;
            const spd = (mode === 'Swarm Overdrive' ? 1.8 : 1.3) + Math.min(1.5, st.tick / 1200);
            st.drones.push({ x: cx + Math.cos(a) * dist, y: cy + Math.sin(a) * dist, vx: -Math.cos(a) * spd, vy: -Math.sin(a) * spd });
          }

          ctx.fillStyle = '#040814';
          ctx.fillRect(0, 0, c.width, c.height);

          // Lasers
          ctx.fillStyle = '#A3E635';
          st.lasers = st.lasers.filter((l) => {
            l.x += l.vx; l.y += l.vy;
            ctx.beginPath(); ctx.arc(l.x, l.y, 3, 0, Math.PI * 2); ctx.fill();
            return l.x > 0 && l.x < c.width && l.y > 0 && l.y < c.height;
          });

          // Drones
          st.drones = st.drones.filter((d) => {
            d.x += d.vx; d.y += d.vy;
            for (let i = st.lasers.length - 1; i >= 0; i--) {
              if (Math.hypot(st.lasers[i].x - d.x, st.lasers[i].y - d.y) < 14) {
                st.lasers.splice(i, 1);
                st.score += 20;
                setScore(st.score);
                soundFX.pop();
                return false;
              }
            }
            if (Math.hypot(d.x - cx, d.y - cy) < 22) {
              st.shield -= 1;
              setShield(st.shield);
              soundFX.error();
              if (st.shield <= 0) {
                st.over = true;
                setRunning(false);
                recordGameResult({ gameId: 'laser-defense', mode, score: st.score, unit: 'pts' });
              }
              return false;
            }
            ctx.fillStyle = '#FB7185';
            ctx.beginPath(); ctx.arc(d.x, d.y, 9, 0, Math.PI * 2); ctx.fill();
            return true;
          });

          // Core turret
          ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fillStyle = '#1E293B'; ctx.fill();
          ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3; ctx.stroke();
          ctx.strokeStyle = '#A3E635'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(st.angle) * 24, cy + Math.sin(st.angle) * 24); ctx.stroke();
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  const aimAt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    stRef.current.angle = Math.atan2(y - c.height / 2, x - c.width / 2);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Normal', 'Swarm Overdrive'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Shield: <strong className="text-sky-400">{shield}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={380}
          height={360}
          onMouseMove={(e) => aimAt(e.clientX, e.clientY)}
          onTouchMove={(e) => { if (e.touches[0]) aimAt(e.touches[0].clientX, e.touches[0].clientY); }}
          onTouchStart={(e) => { if (e.touches[0]) aimAt(e.touches[0].clientX, e.touches[0].clientY); }}
          className="w-full max-w-[380px] rounded-xl border border-slate-800 cursor-crosshair touch-none"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Core Breached Score: {score}</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Defend Again' : 'Start Laser Defense'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. TREASURE HUNTER (Fog-of-War Grid Exploration & Relic Collection)
// ============================================================================
export const TreasureHunter: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Island Expedition' | 'Deep Cavern'>('Island Expedition');
  const SIZE = 6;

  const generateMap = (m: 'Island Expedition' | 'Deep Cavern') => {
    const traps = m === 'Deep Cavern' ? 7 : 5;
    const treasures = 6;
    const types = Array(SIZE * SIZE).fill('empty') as ('empty' | 'treasure' | 'trap')[];
    let placed = 0;
    while (placed < treasures) {
      const i = Math.floor(Math.random() * types.length);
      if (types[i] === 'empty') { types[i] = 'treasure'; placed++; }
    }
    placed = 0;
    while (placed < traps) {
      const i = Math.floor(Math.random() * types.length);
      if (types[i] === 'empty') { types[i] = 'trap'; placed++; }
    }
    return types;
  };

  const [tiles, setTiles] = useState(() => generateMap('Island Expedition'));
  const [revealed, setRevealed] = useState<boolean[]>(() => Array(SIZE * SIZE).fill(false));
  const [digsLeft, setDigsLeft] = useState(16);
  const [found, setFound] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const reset = (m: 'Island Expedition' | 'Deep Cavern' = mode) => {
    setMode(m);
    setTiles(generateMap(m));
    setRevealed(Array(SIZE * SIZE).fill(false));
    setDigsLeft(16);
    setFound(0);
    setScore(0);
    setDone(false);
    soundFX.click();
  };

  const countNearbyTreasures = (idx: number) => {
    const r = Math.floor(idx / SIZE), c = idx % SIZE;
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && tiles[nr * SIZE + nc] === 'treasure') count++;
      }
    }
    return count;
  };

  const dig = (idx: number) => {
    if (done || revealed[idx]) return;
    const nextRev = [...revealed];
    nextRev[idx] = true;
    setRevealed(nextRev);
    const nextDigs = digsLeft - 1;
    let nextScore = score;
    let nextFound = found;

    if (tiles[idx] === 'treasure') {
      nextFound += 1;
      nextScore += 150;
      soundFX.victory();
    } else if (tiles[idx] === 'trap') {
      nextScore = Math.max(0, nextScore - 75);
      soundFX.error();
    } else {
      nextScore += 10;
      soundFX.tick();
    }
    setFound(nextFound);
    setScore(nextScore);
    setDigsLeft(nextDigs);

    if (nextFound === 6 || nextDigs <= 0) {
      setDone(true);
      setRevealed(Array(SIZE * SIZE).fill(true));
      const finalScore = nextScore + (nextFound === 6 ? nextDigs * 40 : 0);
      setScore(finalScore);
      recordGameResult({ gameId: 'treasure-hunter', mode, score: finalScore, unit: 'pts' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Island Expedition', 'Deep Cavern'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="flex items-center gap-4 text-sm font-bold text-slate-300">
        <span>Relics: <strong className="text-amber-400">{found}/6</strong></span>
        <span>Digs Left: <strong className="text-white">{digsLeft}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      <div className="grid grid-cols-6 gap-1.5 p-2.5 rounded-2xl bg-slate-900 border border-slate-800 w-full max-w-[340px] aspect-square">
        {tiles.map((t, idx) => {
          const isRev = revealed[idx];
          const near = countNearbyTreasures(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => dig(idx)}
              className={`rounded-xl font-black text-base flex items-center justify-center transition-all border ${
                !isRev
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-500'
                  : t === 'treasure'
                    ? 'bg-amber-400/25 border-amber-400 text-amber-300'
                    : t === 'trap'
                      ? 'bg-rose-500/25 border-rose-500 text-rose-300'
                      : 'bg-slate-950 border-slate-800 text-sky-400'
              }`}
            >
              {!isRev ? '?' : t === 'treasure' ? '💎' : t === 'trap' ? '💣' : near > 0 ? near : '·'}
            </button>
          );
        })}
      </div>

      <div className="text-xs text-slate-400 text-center">Numbers on dug tiles show how many treasures hide in adjacent squares.</div>
      {done && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Expedition Over ({found}/6 Relics, {score} pts) New Map
        </button>
      )}
    </div>
  );
};
