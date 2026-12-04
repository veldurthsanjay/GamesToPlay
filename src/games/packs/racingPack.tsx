import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, ArrowLeft, ArrowRight, ArrowUp, ArrowDown } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. HIGHWAY RACER (4-Lane Traffic Dodger + Nitro Boost)
// ============================================================================
export const HighwayRacer: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Cruise' | 'Turbo Highway'>('Cruise');
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(120);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    lane: 1,
    x: 135,
    cars: [] as { lane: number; y: number; color: string; speed: number }[],
    coins: [] as { lane: number; y: number }[],
    stripeY: 0,
    score: 0,
    baseSpeed: 4.5,
    tick: 0,
    over: false,
  });

  const laneX = (lane: number) => 55 + lane * 80;

  const start = useCallback((m: 'Cruise' | 'Turbo Highway' = mode) => {
    setMode(m);
    stRef.current = {
      lane: 1,
      x: laneX(1),
      cars: [],
      coins: [],
      stripeY: 0,
      score: 0,
      baseSpeed: m === 'Turbo Highway' ? 6.4 : 4.6,
      tick: 0,
      over: false,
    };
    setScore(0);
    setSpeedKmh(m === 'Turbo Highway' ? 180 : 120);
    setRunning(true);
    soundFX.click();
  }, [mode]);

  const shiftLane = useCallback((delta: number) => {
    if (!running) return;
    stRef.current.lane = Math.max(0, Math.min(3, stRef.current.lane + delta));
    soundFX.tick();
  }, [running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') shiftLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd') shiftLane(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shiftLane]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const colors = ['#F43F5E', '#38BDF8', '#FBBF24', '#A78BFA', '#FB923C'];

    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          st.tick++;
          const spd = st.baseSpeed + Math.min(5, st.tick / 550);
          st.stripeY = (st.stripeY + spd * 2) % 40;
          st.x += (laneX(st.lane) - st.x) * 0.25;
          if (st.tick % 6 === 0) {
            st.score += 1;
            setScore(st.score);
            setSpeedKmh(Math.round(spd * 30));
          }
          if (st.tick % (mode === 'Turbo Highway' ? 28 : 38) === 0) {
            st.cars.push({
              lane: Math.floor(Math.random() * 4),
              y: -70,
              color: colors[Math.floor(Math.random() * colors.length)],
              speed: spd * (0.75 + Math.random() * 0.45),
            });
          }
          if (st.tick % 55 === 0) {
            st.coins.push({ lane: Math.floor(Math.random() * 4), y: -30 });
          }

          // Background road
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(20, 0, c.width - 40, c.height);
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(16, 0, 4, c.height);
          ctx.fillRect(c.width - 20, 0, 4, c.height);

          // Lane dividers
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          for (let l = 1; l < 4; l++) {
            const lx = 20 + l * 80;
            for (let y = -40 + st.stripeY; y < c.height; y += 40) {
              ctx.fillRect(lx - 2, y, 4, 22);
            }
          }

          // Coins
          st.coins = st.coins.filter((coin) => {
            coin.y += spd;
            const cx = laneX(coin.lane);
            ctx.beginPath();
            ctx.arc(cx, coin.y, 10, 0, Math.PI * 2);
            ctx.fillStyle = '#FBBF24';
            ctx.fill();
            if (Math.abs(cx - st.x) < 26 && Math.abs(coin.y - 315) < 34) {
              st.score += 50;
              setScore(st.score);
              soundFX.pop();
              return false;
            }
            return coin.y < c.height + 20;
          });

          // Traffic cars
          st.cars = st.cars.filter((car) => {
            car.y += car.speed;
            const cx = laneX(car.lane);
            ctx.fillStyle = car.color;
            ctx.fillRect(cx - 18, car.y - 30, 36, 60);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(cx - 13, car.y - 16, 26, 14);
            if (Math.abs(cx - st.x) < 30 && Math.abs(car.y - 315) < 52) {
              st.over = true;
              setRunning(false);
              soundFX.error();
              recordGameResult({ gameId: 'highway-racer', mode, score: st.score, unit: 'm' });
            }
            return car.y < c.height + 70;
          });

          // Player car
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(st.x - 18, 285, 36, 60);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(st.x - 13, 297, 26, 16);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(st.x - 14, 285, 7, 5);
          ctx.fillRect(st.x + 7, 285, 7, 5);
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
          {(['Cruise', 'Turbo Highway'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span><strong className="text-sky-400">{speedKmh}</strong> km/h</span>
          <span>Dist: <strong className="text-lime-400">{score}m</strong></span>
        </div>
      </div>

      <div className="relative">
        <canvas ref={canvasRef} width={360} height={380} className="w-full max-w-[360px] rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Distance: {score}m</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Race Again' : 'Start Highway Racer'}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-3 w-full max-w-[360px]">
        <button onClick={() => shiftLane(-1)} className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center gap-1"><ArrowLeft className="w-5 h-5" /> Left</button>
        <button onClick={() => shiftLane(1)} className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center gap-1">Right <ArrowRight className="w-5 h-5" /></button>
      </div>
    </div>
  );
};

// ============================================================================
// 2. DRIFT CIRCUIT (Top-Down Oval/Circuit Time-Trial Drift Racer)
// ============================================================================
export const DriftCircuit: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Speedway Oval' | 'Technical Circuit'>('Speedway Oval');
  const [laps, setLaps] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    x: 220, y: 295, angle: 0, speed: 0,
    left: false, right: false, accel: true,
    checkpoint: false, laps: 0, startTime: 0, finished: false,
  });

  const start = (m: 'Speedway Oval' | 'Technical Circuit' = mode) => {
    setMode(m);
    stRef.current = { x: 220, y: 295, angle: 0, speed: 2.2, left: false, right: false, accel: true, checkpoint: false, laps: 0, startTime: performance.now(), finished: false };
    setLaps(0);
    setElapsed(0);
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
      if (c && !st.finished) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const cx = 220, cy = 180;
          const rxOut = 185, ryOut = 140;
          const rxIn = mode === 'Technical Circuit' ? 115 : 100;
          const ryIn = mode === 'Technical Circuit' ? 85 : 70;

          if (st.left) st.angle -= 0.062;
          if (st.right) st.angle += 0.062;

          const nx = (st.x - cx) / rxOut, ny = (st.y - cy) / ryOut;
          const distOut = nx * nx + ny * ny;
          const ix = (st.x - cx) / rxIn, iy = (st.y - cy) / ryIn;
          const distIn = ix * ix + iy * iy;
          const onRoad = distOut <= 1.04 && distIn >= 0.92;

          const targetSpd = onRoad ? 4.4 : 2.1;
          st.speed += (targetSpd - st.speed) * 0.08;
          st.x = Math.max(16, Math.min(c.width - 16, st.x + Math.cos(st.angle) * st.speed));
          st.y = Math.max(16, Math.min(c.height - 16, st.y + Math.sin(st.angle) * st.speed));

          if (st.y < 120 && Math.abs(st.x - cx) < 60) st.checkpoint = true;
          if (st.checkpoint && st.y > 240 && st.x > cx - 15 && st.x < cx + 25) {
            st.checkpoint = false;
            st.laps += 1;
            setLaps(st.laps);
            soundFX.success();
            if (st.laps >= 3) {
              st.finished = true;
              const sec = Number(((performance.now() - st.startTime) / 1000).toFixed(2));
              setElapsed(sec);
              setRunning(false);
              soundFX.victory();
              recordGameResult({ gameId: 'drift-circuit', mode, score: Math.round(sec * 10) / 10, unit: 'sec' });
            }
          }

          setElapsed(Number(((performance.now() - st.startTime) / 1000).toFixed(1)));

          // Draw track
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rxOut, ryOut, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.strokeStyle = '#A3E635';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(cx, cy, rxIn, ryIn, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#0F172A';
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Start/Finish line
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(cx - 3, cy + ryIn, 6, ryOut - ryIn);

          // Car
          ctx.save();
          ctx.translate(st.x, st.y);
          ctx.rotate(st.angle);
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(-13, -7, 26, 14);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(2, -5, 7, 10);
          ctx.restore();
        }
      }
      if (!stRef.current.finished) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Speedway Oval', 'Technical Circuit'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Lap: <strong className="text-lime-400">{laps}/3</strong></span>
          <span>Time: <strong className="text-white">{elapsed.toFixed(1)}s</strong></span>
        </div>
      </div>

      <div className="relative w-full max-w-[440px]">
        <canvas ref={canvasRef} width={440} height={360} className="w-full rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {laps >= 3 && <div className="text-xl font-extrabold text-lime-400">3 Laps Completed in {elapsed.toFixed(2)}s!</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {laps >= 3 ? 'Race Again' : 'Start 3-Lap Time Trial'}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-3 w-full max-w-[440px]">
        <button
          onMouseDown={() => { stRef.current.left = true; }}
          onMouseUp={() => { stRef.current.left = false; }}
          onMouseLeave={() => { stRef.current.left = false; }}
          onTouchStart={() => { stRef.current.left = true; }}
          onTouchEnd={() => { stRef.current.left = false; }}
          className="flex-1 py-3 rounded-xl bg-slate-800 active:bg-lime-400 active:text-slate-950 text-white font-bold"
        >
          ↺ Steer Left
        </button>
        <button
          onMouseDown={() => { stRef.current.right = true; }}
          onMouseUp={() => { stRef.current.right = false; }}
          onMouseLeave={() => { stRef.current.right = false; }}
          onTouchStart={() => { stRef.current.right = true; }}
          onTouchEnd={() => { stRef.current.right = false; }}
          className="flex-1 py-3 rounded-xl bg-slate-800 active:bg-lime-400 active:text-slate-950 text-white font-bold"
        >
          Steer Right ↻
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MOTO STUNT BIKE (Hill & Ramp Jump + Mid-Air Flip Combos)
// ============================================================================
export const MotoStuntBike: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Hill Course' | 'Mega Ramps'>('Hill Course');
  const [score, setScore] = useState(0);
  const [flips, setFlips] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    dist: 0,
    y: 220,
    vy: 0,
    angle: 0,
    airRot: 0,
    grounded: true,
    leanBack: false,
    leanFwd: false,
    score: 0,
    flips: 0,
    over: false,
  });

  const start = (m: 'Hill Course' | 'Mega Ramps' = mode) => {
    setMode(m);
    stRef.current = { dist: 0, y: 220, vy: 0, angle: 0, airRot: 0, grounded: true, leanBack: false, leanFwd: false, score: 0, flips: 0, over: false };
    setScore(0);
    setFlips(0);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.leanBack = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.leanFwd = true;
      if ((e.key === ' ' || e.key === 'ArrowUp') && stRef.current.grounded) {
        stRef.current.vy = mode === 'Mega Ramps' ? -10.5 : -8.8;
        stRef.current.grounded = false;
        soundFX.pop();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.leanBack = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.leanFwd = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const terrainY = (x: number) => {
      const amp = mode === 'Mega Ramps' ? 48 : 30;
      return 235 + Math.sin(x * 0.012) * amp + Math.cos(x * 0.025) * (amp * 0.45);
    };

    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c && !st.over) {
        const ctx = c.getContext('2d');
        if (ctx) {
          st.dist += 4.6;
          const ground = terrainY(st.dist + 120) - 18;
          const slope = (terrainY(st.dist + 132) - terrainY(st.dist + 108)) / 24;
          const slopeAngle = Math.atan(slope);

          if (!st.grounded) {
            st.vy += 0.36;
            st.y += st.vy;
            if (st.leanBack) { st.angle -= 0.12; st.airRot += 0.12; }
            if (st.leanFwd) { st.angle += 0.12; st.airRot += 0.12; }
            if (st.y >= ground) {
              const norm = Math.abs(((st.angle - slopeAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
              if (norm < 1.25) {
                // Crashed upside down
                st.over = true;
                setRunning(false);
                soundFX.error();
                recordGameResult({ gameId: 'moto-stunt-bike', mode, score: st.score, unit: 'pts' });
              } else {
                const fullFlips = Math.floor(st.airRot / (Math.PI * 1.75));
                if (fullFlips > 0) {
                  st.flips += fullFlips;
                  st.score += fullFlips * 250;
                  setFlips(st.flips);
                  soundFX.victory();
                }
                st.y = ground;
                st.vy = 0;
                st.grounded = true;
                st.angle = slopeAngle;
                st.airRot = 0;
              }
            }
          } else {
            st.y = ground;
            st.angle = slopeAngle;
            if (slope < -0.55) {
              st.vy = -7.8;
              st.grounded = false;
            }
          }

          if (Math.floor(st.dist) % 20 === 0) {
            st.score += 5;
            setScore(st.score);
          }

          // Render
          ctx.fillStyle = '#0B1220';
          ctx.fillRect(0, 0, c.width, c.height);

          ctx.beginPath();
          ctx.moveTo(0, c.height);
          for (let px = 0; px <= c.width; px += 8) {
            ctx.lineTo(px, terrainY(st.dist + px));
          }
          ctx.lineTo(c.width, c.height);
          ctx.closePath();
          ctx.fillStyle = '#1E293B';
          ctx.fill();
          ctx.strokeStyle = '#A3E635';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Bike
          ctx.save();
          ctx.translate(120, st.y);
          ctx.rotate(st.angle);
          ctx.fillStyle = '#94A3B8';
          ctx.beginPath();
          ctx.arc(-14, 10, 9, 0, Math.PI * 2);
          ctx.arc(14, 10, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(-14, -4, 28, 9);
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(-2, -12, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  const jump = () => {
    if (running && stRef.current.grounded) {
      stRef.current.vy = mode === 'Mega Ramps' ? -10.5 : -8.8;
      stRef.current.grounded = false;
      soundFX.pop();
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Hill Course', 'Mega Ramps'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Flips: <strong className="text-amber-400">{flips}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative w-full">
        <canvas ref={canvasRef} width={460} height={300} className="w-full rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Crash! Score: {score} pts ({flips} flips)</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Ride Again' : 'Start Moto Stunt Bike'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 w-full">
        <button onMouseDown={() => { stRef.current.leanBack = true; }} onMouseUp={() => { stRef.current.leanBack = false; }} onTouchStart={() => { stRef.current.leanBack = true; }} onTouchEnd={() => { stRef.current.leanBack = false; }} className="py-3 rounded-xl bg-slate-800 text-white font-bold text-sm">↺ Backflip</button>
        <button onClick={jump} className="py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">▲ Jump</button>
        <button onMouseDown={() => { stRef.current.leanFwd = true; }} onMouseUp={() => { stRef.current.leanFwd = false; }} onTouchStart={() => { stRef.current.leanFwd = true; }} onTouchEnd={() => { stRef.current.leanFwd = false; }} className="py-3 rounded-xl bg-slate-800 text-white font-bold text-sm">Frontflip ↻</button>
      </div>
    </div>
  );
};

// ============================================================================
// 4. TRAFFIC DODGE BIKE (High-Speed Lane Weaving + Near-Miss Combo)
// ============================================================================
export const TrafficDodgeBike: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'City Express' | 'Night Rush'>('City Express');
  const [score, setScore] = useState(0);
  const [nearMisses, setNearMisses] = useState(0);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    x: 180,
    left: false,
    right: false,
    obstacles: [] as { x: number; y: number; w: number; h: number; passed: boolean; color: string }[],
    score: 0,
    near: 0,
    tick: 0,
    over: false,
  });

  const start = (m: 'City Express' | 'Night Rush' = mode) => {
    setMode(m);
    stRef.current = { x: 180, left: false, right: false, obstacles: [], score: 0, near: 0, tick: 0, over: false };
    setScore(0);
    setNearMisses(0);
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
          const spd = (mode === 'Night Rush' ? 6.2 : 4.8) + Math.min(4.5, st.tick / 450);
          if (st.left) st.x = Math.max(36, st.x - 5.5);
          if (st.right) st.x = Math.min(c.width - 36, st.x + 5.5);

          if (st.tick % (mode === 'Night Rush' ? 24 : 32) === 0) {
            st.obstacles.push({
              x: 42 + Math.random() * (c.width - 84),
              y: -70,
              w: 38,
              h: 64,
              passed: false,
              color: mode === 'Night Rush' ? '#FB7185' : '#38BDF8',
            });
          }
          if (st.tick % 5 === 0) { st.score += 2; setScore(st.score); }

          ctx.fillStyle = mode === 'Night Rush' ? '#020617' : '#1E293B';
          ctx.fillRect(0, 0, c.width, c.height);

          // Road lines
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.setLineDash([18, 18]);
          ctx.lineDashOffset = -(st.tick * spd) % 36;
          for (const lx of [120, 240]) {
            ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, c.height); ctx.stroke();
          }
          ctx.setLineDash([]);

          // Obstacles
          st.obstacles = st.obstacles.filter((o) => {
            o.y += spd;
            ctx.fillStyle = o.color;
            ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
            const dx = Math.abs(o.x - st.x);
            const dy = Math.abs(o.y - 315);
            if (dx < 24 && dy < 44) {
              st.over = true;
              setRunning(false);
              soundFX.error();
              recordGameResult({ gameId: 'traffic-dodge-bike', mode, score: st.score, unit: 'pts' });
            } else if (!o.passed && o.y > 330 && dx < 54) {
              o.passed = true;
              st.near += 1;
              st.score += 75;
              setNearMisses(st.near);
              setScore(st.score);
              soundFX.success();
            }
            return o.y < c.height + 60;
          });

          // Slim motorcycle
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(st.x - 8, 294, 16, 42);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(st.x - 4, 292, 8, 6);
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
          {(['City Express', 'Night Rush'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold text-slate-300">
          <span>Near Miss: <strong className="text-amber-400">{nearMisses}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative">
        <canvas ref={canvasRef} width={360} height={380} className="w-full max-w-[360px] rounded-xl border border-slate-800" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Score: {score} pts</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Ride Again' : 'Start Traffic Dodge Bike'}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-3 w-full max-w-[360px]">
        <button onMouseDown={() => { stRef.current.left = true; }} onMouseUp={() => { stRef.current.left = false; }} onTouchStart={() => { stRef.current.left = true; }} onTouchEnd={() => { stRef.current.left = false; }} className="flex-1 py-3 rounded-xl bg-slate-800 text-white font-bold">◀ Weave Left</button>
        <button onMouseDown={() => { stRef.current.right = true; }} onMouseUp={() => { stRef.current.right = false; }} onTouchStart={() => { stRef.current.right = true; }} onTouchEnd={() => { stRef.current.right = false; }} className="flex-1 py-3 rounded-xl bg-slate-800 text-white font-bold">Weave Right ▶</button>
      </div>
    </div>
  );
};

// ============================================================================
// 5. PARKING MASTER (6 Precision Top-Down Parking Levels)
// ============================================================================
const PARKING_LEVELS = [
  { start: { x: 70, y: 260, a: 0 }, goal: { x: 350, y: 80, w: 68, h: 40 }, obstacles: [{ x: 180, y: 120, w: 60, h: 120 }] },
  { start: { x: 70, y: 80, a: 0 }, goal: { x: 340, y: 250, w: 68, h: 40 }, obstacles: [{ x: 160, y: 40, w: 45, h: 160 }, { x: 250, y: 140, w: 45, h: 160 }] },
  { start: { x: 350, y: 260, a: Math.PI }, goal: { x: 70, y: 70, w: 68, h: 40 }, obstacles: [{ x: 160, y: 130, w: 120, h: 42 }, { x: 60, y: 190, w: 70, h: 36 }] },
  { start: { x: 70, y: 260, a: -Math.PI / 2 }, goal: { x: 340, y: 80, w: 68, h: 40 }, obstacles: [{ x: 140, y: 150, w: 160, h: 36 }, { x: 240, y: 50, w: 36, h: 100 }] },
  { start: { x: 70, y: 160, a: 0 }, goal: { x: 350, y: 160, w: 68, h: 40 }, obstacles: [{ x: 170, y: 80, w: 38, h: 160 }, { x: 250, y: 20, w: 38, h: 110 }, { x: 250, y: 200, w: 38, h: 110 }] },
  { start: { x: 70, y: 260, a: 0 }, goal: { x: 210, y: 65, w: 68, h: 40 }, obstacles: [{ x: 110, y: 50, w: 60, h: 90 }, { x: 295, y: 50, w: 60, h: 90 }, { x: 160, y: 190, w: 130, h: 38 }] },
];

export const ParkingMaster: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [hits, setHits] = useState(0);
  const [status, setStatus] = useState<'playing' | 'cleared' | 'won'>('playing');

  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const carRef = useRef({ x: 70, y: 260, a: 0, v: 0 });

  const loadLevel = useCallback((idx: number) => {
    const lv = PARKING_LEVELS[idx];
    carRef.current = { x: lv.start.x, y: lv.start.y, a: lv.start.a, v: 0 };
    setLevelIdx(idx);
    setStatus('playing');
    soundFX.click();
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); keysRef.current.up = true; }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); keysRef.current.down = true; }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); keysRef.current.left = true; }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); keysRef.current.right = true; }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's') keysRef.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const lv = PARKING_LEVELS[levelIdx];
      const car = carRef.current;
      const k = keysRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          if (status === 'playing') {
            if (k.up) car.v = Math.min(2.8, car.v + 0.14);
            else if (k.down) car.v = Math.max(-2.1, car.v - 0.14);
            else car.v *= 0.9;

            if (Math.abs(car.v) > 0.15) {
              const dir = car.v > 0 ? 1 : -1;
              if (k.left) car.a -= 0.045 * dir;
              if (k.right) car.a += 0.045 * dir;
            }
            const nx = Math.max(22, Math.min(c.width - 22, car.x + Math.cos(car.a) * car.v));
            const ny = Math.max(22, Math.min(c.height - 22, car.y + Math.sin(car.a) * car.v));

            const hitObs = lv.obstacles.some(
              (o) => nx + 16 > o.x && nx - 16 < o.x + o.w && ny + 12 > o.y && ny - 12 < o.y + o.h
            );
            if (hitObs) {
              car.v = -car.v * 0.5;
              setHits((h) => h + 1);
              soundFX.error();
            } else {
              car.x = nx;
              car.y = ny;
            }

            // Check parked inside goal bay
            const inGoal =
              car.x > lv.goal.x + 8 &&
              car.x < lv.goal.x + lv.goal.w - 8 &&
              car.y > lv.goal.y + 6 &&
              car.y < lv.goal.y + lv.goal.h - 6 &&
              Math.abs(car.v) < 0.45;
            if (inGoal) {
              soundFX.victory();
              if (levelIdx + 1 >= PARKING_LEVELS.length) {
                setStatus('won');
                recordGameResult({ gameId: 'parking-master', mode: '6-Level Course', score: Math.max(200, 1200 - hits * 40), unit: 'pts' });
              } else {
                setStatus('cleared');
              }
            }
          }

          // Render parking lot
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, c.width, c.height);

          // Goal bay
          ctx.fillStyle = 'rgba(163, 230, 53, 0.18)';
          ctx.fillRect(lv.goal.x, lv.goal.y, lv.goal.w, lv.goal.h);
          ctx.strokeStyle = '#A3E635';
          ctx.lineWidth = 3;
          ctx.strokeRect(lv.goal.x, lv.goal.y, lv.goal.w, lv.goal.h);
          ctx.fillStyle = '#A3E635';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PARK', lv.goal.x + lv.goal.w / 2, lv.goal.y + lv.goal.h / 2 + 4);

          // Obstacles
          for (const o of lv.obstacles) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(o.x, o.y, o.w, o.h);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            ctx.strokeRect(o.x, o.y, o.w, o.h);
          }

          // Car
          ctx.save();
          ctx.translate(car.x, car.y);
          ctx.rotate(car.a);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(-18, -10, 36, 20);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(2, -7, 9, 14);
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(15, -8, 3, 5);
          ctx.fillRect(15, 3, 3, 5);
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [levelIdx, status, hits, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Level <strong className="text-lime-400">{levelIdx + 1} / {PARKING_LEVELS.length}</strong></span>
        <span>Bumps: <strong className="text-rose-400">{hits}</strong></span>
        <button onClick={() => loadLevel(levelIdx)} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Retry</button>
      </div>

      <div className="relative w-full">
        <canvas ref={canvasRef} width={440} height={310} className="w-full rounded-xl border border-slate-800" />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            <div className="text-xl font-extrabold text-lime-400">
              {status === 'won' ? 'All 6 Bays Parked!' : `Bay ${levelIdx + 1} Parked Cleanly!`}
            </div>
            <button
              onClick={() => (status === 'won' ? (setHits(0), loadLevel(0)) : loadLevel(levelIdx + 1))}
              className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm"
            >
              {status === 'won' ? 'Play Full Course Again' : 'Next Parking Level →'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 w-full">
        <button onMouseDown={() => { keysRef.current.left = true; }} onMouseUp={() => { keysRef.current.left = false; }} onTouchStart={() => { keysRef.current.left = true; }} onTouchEnd={() => { keysRef.current.left = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <button onMouseDown={() => { keysRef.current.up = true; }} onMouseUp={() => { keysRef.current.up = false; }} onTouchStart={() => { keysRef.current.up = true; }} onTouchEnd={() => { keysRef.current.up = false; }} className="py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold flex items-center justify-center"><ArrowUp className="w-5 h-5" /></button>
        <button onMouseDown={() => { keysRef.current.down = true; }} onMouseUp={() => { keysRef.current.down = false; }} onTouchStart={() => { keysRef.current.down = true; }} onTouchEnd={() => { keysRef.current.down = false; }} className="py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center justify-center"><ArrowDown className="w-5 h-5" /></button>
        <button onMouseDown={() => { keysRef.current.right = true; }} onMouseUp={() => { keysRef.current.right = false; }} onTouchStart={() => { keysRef.current.right = true; }} onTouchEnd={() => { keysRef.current.right = false; }} className="py-2.5 rounded-xl bg-slate-800 text-white font-bold flex items-center justify-center"><ArrowRight className="w-5 h-5" /></button>
      </div>
    </div>
  );
};

// ============================================================================
// 6. DRAG STRIP SPRINT (Quarter-Mile Precision Gear Shifting)
// ============================================================================
export const DragStripSprint: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [tier, setTier] = useState<'Street Class' | 'Pro Stock' | 'Hyper Class'>('Street Class');
  const [phase, setPhase] = useState<'idle' | 'countdown' | 'racing' | 'done'>('idle');
  const [light, setLight] = useState(0);
  const [rpm, setRpm] = useState(1200);
  const [gear, setGear] = useState(1);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [finishTime, setFinishTime] = useState(0);
  const [shiftMsg, setShiftMsg] = useState('Shift when RPM enters the green zone (7200–8500)!');

  const stRef = useRef({ rpm: 1500, gear: 1, speed: 0, dist: 0, startTime: 0, over: false });

  const startRace = (t: 'Street Class' | 'Pro Stock' | 'Hyper Class' = tier) => {
    setTier(t);
    setPhase('countdown');
    setLight(1);
    setGear(1);
    setRpm(2000);
    setProgress(0);
    setSpeed(0);
    setShiftMsg('Wait for GREEN light...');
    soundFX.tick();
    setTimeout(() => { setLight(2); soundFX.tick(); }, 600);
    setTimeout(() => { setLight(3); soundFX.tick(); }, 1200);
    setTimeout(() => {
      setLight(4);
      soundFX.success();
      stRef.current = { rpm: 3200, gear: 1, speed: 20, dist: 0, startTime: performance.now(), over: false };
      setPhase('racing');
      setShiftMsg('GO! Tap SHIFT / Space in the green RPM zone!');
    }, 1800);
  };

  useEffect(() => {
    if (phase !== 'racing') return;
    const power = tier === 'Hyper Class' ? 1.45 : tier === 'Pro Stock' ? 1.22 : 1.0;
    const iv = setInterval(() => {
      const st = stRef.current;
      if (st.over) return;
      const revRate = (210 - st.gear * 22) * power;
      st.rpm = Math.min(9200, st.rpm + revRate);
      const accel = st.rpm > 8700 ? 0.3 : (st.rpm / 6500) * (2.6 - st.gear * 0.25) * power;
      st.speed = Math.min(340, st.speed + accel);
      st.dist += st.speed * 0.018;
      setRpm(Math.round(st.rpm));
      setSpeed(Math.round(st.speed));
      setProgress(Math.min(100, (st.dist / 402) * 100));
      if (st.dist >= 402) {
        st.over = true;
        const sec = Number(((performance.now() - st.startTime) / 1000).toFixed(2));
        setFinishTime(sec);
        setPhase('done');
        soundFX.victory();
        recordGameResult({ gameId: 'drag-strip-sprint', mode: tier, score: sec, unit: 'sec' });
      }
    }, 40);
    return () => clearInterval(iv);
  }, [phase, tier, recordGameResult]);

  const shiftUp = useCallback(() => {
    if (phase !== 'racing') return;
    const st = stRef.current;
    if (st.gear >= 6) return;
    const perfect = st.rpm >= 7200 && st.rpm <= 8550;
    const good = st.rpm >= 6200 && st.rpm < 7200;
    st.gear += 1;
    st.rpm = 3800;
    if (perfect) {
      st.speed += 22;
      setShiftMsg(`PERFECT SHIFT into Gear ${st.gear}! +Boost`);
      soundFX.success();
    } else if (good) {
      st.speed += 8;
      setShiftMsg(`Good shift into Gear ${st.gear}`);
      soundFX.pop();
    } else {
      st.speed = Math.max(20, st.speed - 10);
      setShiftMsg(st.rpm < 6200 ? 'Too early! Lost momentum.' : 'Over-revved! Slight bog.');
      soundFX.error();
    }
    setGear(st.gear);
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); shiftUp(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shiftUp]);

  const rpmPct = Math.min(100, (rpm / 9200) * 100);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['Street Class', 'Pro Stock', 'Hyper Class'] as const).map((t) => (
          <button key={t} onClick={() => startRace(t)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${tier === t ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{t}</button>
        ))}
      </div>

      {/* Starting Tree */}
      <div className="flex gap-3 p-2.5 rounded-xl bg-slate-900 border border-slate-800">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className={`w-6 h-6 rounded-full ${light >= n ? (n === 4 ? 'bg-lime-400 shadow-lg shadow-lime-400/60' : 'bg-amber-400') : 'bg-slate-800'}`} />
        ))}
      </div>

      {/* Track bar */}
      <div className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex justify-between text-xs font-bold text-slate-400">
          <span>START</span>
          <span>QUARTER MILE (402m)</span>
          <span>FINISH</span>
        </div>
        <div className="relative h-6 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
          <div className="h-full bg-lime-400/25" style={{ width: `${progress}%` }} />
          <div className="absolute top-1 bottom-1 w-6 rounded-full bg-lime-400" style={{ left: `calc(${Math.min(94, progress)}%)` }} />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center pt-1">
          <div className="p-2 rounded-xl bg-slate-950"><div className="text-[11px] text-slate-400">SPEED</div><div className="text-xl font-black text-white">{speed} <span className="text-xs">km/h</span></div></div>
          <div className="p-2 rounded-xl bg-slate-950"><div className="text-[11px] text-slate-400">GEAR</div><div className="text-xl font-black text-lime-400">{gear} / 6</div></div>
          <div className="p-2 rounded-xl bg-slate-950"><div className="text-[11px] text-slate-400">RPM</div><div className="text-xl font-black text-sky-400">{rpm}</div></div>
        </div>

        {/* RPM Tachometer bar with green sweet spot */}
        <div className="relative h-7 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
          <div className="absolute top-0 bottom-0 bg-lime-400/30 border-x border-lime-400" style={{ left: '78%', width: '15%' }} />
          <div className={`h-full transition-all duration-75 ${rpm > 8600 ? 'bg-rose-500' : rpm >= 7200 ? 'bg-lime-400' : 'bg-sky-400'}`} style={{ width: `${rpmPct}%` }} />
        </div>
        <div className="text-center text-xs font-bold text-amber-300">{shiftMsg}</div>
      </div>

      {phase === 'racing' ? (
        <button onClick={shiftUp} className="w-full py-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.98] text-slate-950 font-black text-base">
          SHIFT UP (Space / Tap)
        </button>
      ) : (
        <button onClick={() => startRace(tier)} className="px-8 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          {phase === 'done' ? `Finished in ${finishTime}s Race Again` : 'Launch Quarter-Mile Run'}
        </button>
      )}
    </div>
  );
};
