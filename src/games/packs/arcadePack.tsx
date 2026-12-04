import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Play, Pause } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. BUBBLE SHOOTER (Canvas Aim, Bank Bounce, Cluster Match-3+)
// ============================================================================
const BUBBLE_COLORS = ['#A3E635', '#38BDF8', '#FB7185', '#FBBF24', '#A78BFA'];

export const BubbleShooter: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(0);
  const [mode, setMode] = useState<'Classic Arcade' | 'Precision Aim'>('Classic Arcade');
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'over'>('playing');
  const stateRef = useRef<{
    cols: number;
    rows: number;
    r: number;
    grid: (number | null)[][];
    aimAngle: number;
    curColor: number;
    nextColor: number;
    shot: { x: number; y: number; vx: number; vy: number; color: number } | null;
    score: number;
    shots: number;
    over: boolean;
  } | null>(null);

  const initGame = useCallback((m: 'Classic Arcade' | 'Precision Aim' = mode) => {
    setMode(m);
    const cols = 10;
    const rows = 11;
    const r = 18;
    const grid: (number | null)[][] = Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, () => (row < 5 ? Math.floor(Math.random() * BUBBLE_COLORS.length) : null))
    );
    stateRef.current = {
      cols,
      rows,
      r,
      grid,
      aimAngle: -Math.PI / 2,
      curColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
      nextColor: Math.floor(Math.random() * BUBBLE_COLORS.length),
      shot: null,
      score: 0,
      shots: 0,
      over: false,
    };
    setScore(0);
    setShots(0);
    setStatus('playing');
    soundFX.click();
  }, [mode]);

  useEffect(() => {
    initGame(mode);
  }, []);

  const cellPos = (row: number, col: number, r: number) => ({
    x: r + col * r * 2 + (row % 2 === 1 ? r : 0),
    y: r + row * (r * 1.82),
  });

  const fire = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.over || st.shot) return;
    const speed = 10;
    st.shot = {
      x: 190,
      y: 410,
      vx: Math.cos(st.aimAngle) * speed,
      vy: Math.sin(st.aimAngle) * speed,
      color: st.curColor,
    };
    st.curColor = st.nextColor;
    st.nextColor = Math.floor(Math.random() * BUBBLE_COLORS.length);
    st.shots += 1;
    setShots(st.shots);
    soundFX.pop();
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (canvas && st) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Update active shot
          if (st.shot) {
            st.shot.x += st.shot.vx;
            st.shot.y += st.shot.vy;
            if (st.shot.x <= st.r) {
              st.shot.x = st.r;
              st.shot.vx *= -1;
            } else if (st.shot.x >= canvas.width - st.r) {
              st.shot.x = canvas.width - st.r;
              st.shot.vx *= -1;
            }
            let hit = st.shot.y <= st.r;
            if (!hit) {
              outer: for (let r = 0; r < st.rows; r++) {
                for (let c = 0; c < st.cols; c++) {
                  if (st.grid[r][c] !== null) {
                    const p = cellPos(r, c, st.r);
                    const d = Math.hypot(st.shot.x - p.x, st.shot.y - p.y);
                    if (d <= st.r * 1.85) {
                      hit = true;
                      break outer;
                    }
                  }
                }
              }
            }
            if (hit) {
              // Snap to closest empty slot
              let bestR = 0, bestC = 0, bestD = Infinity;
              for (let r = 0; r < st.rows; r++) {
                for (let c = 0; c < st.cols; c++) {
                  if (st.grid[r][c] === null) {
                    const p = cellPos(r, c, st.r);
                    const d = Math.hypot(st.shot.x - p.x, st.shot.y - p.y);
                    if (d < bestD) { bestD = d; bestR = r; bestC = c; }
                  }
                }
              }
              const colIdx = st.shot.color;
              st.grid[bestR][bestC] = colIdx;
              st.shot = null;

              // Flood matching colors
              const cluster: [number, number][] = [];
              const visited = new Set<string>();
              const stack: [number, number][] = [[bestR, bestC]];
              visited.add(`${bestR}-${bestC}`);
              while (stack.length) {
                const [cr, cc] = stack.pop()!;
                cluster.push([cr, cc]);
                const p1 = cellPos(cr, cc, st.r);
                for (let nr = Math.max(0, cr - 1); nr <= Math.min(st.rows - 1, cr + 1); nr++) {
                  for (let nc = Math.max(0, cc - 1); nc <= Math.min(st.cols - 1, cc + 1); nc++) {
                    const key = `${nr}-${nc}`;
                    if (!visited.has(key) && st.grid[nr][nc] === colIdx) {
                      const p2 = cellPos(nr, nc, st.r);
                      if (Math.hypot(p1.x - p2.x, p1.y - p2.y) <= st.r * 2.2) {
                        visited.add(key);
                        stack.push([nr, nc]);
                      }
                    }
                  }
                }
              }
              if (cluster.length >= 3) {
                cluster.forEach(([cr, cc]) => { st.grid[cr][cc] = null; });
                // Drop floating bubbles not connected to top row
                const anchored = new Set<string>();
                const q: [number, number][] = [];
                for (let c = 0; c < st.cols; c++) {
                  if (st.grid[0][c] !== null) { anchored.add(`0-${c}`); q.push([0, c]); }
                }
                while (q.length) {
                  const [cr, cc] = q.pop()!;
                  const p1 = cellPos(cr, cc, st.r);
                  for (let nr = Math.max(0, cr - 1); nr <= Math.min(st.rows - 1, cr + 1); nr++) {
                    for (let nc = Math.max(0, cc - 1); nc <= Math.min(st.cols - 1, cc + 1); nc++) {
                      const k = `${nr}-${nc}`;
                      if (!anchored.has(k) && st.grid[nr][nc] !== null) {
                        const p2 = cellPos(nr, nc, st.r);
                        if (Math.hypot(p1.x - p2.x, p1.y - p2.y) <= st.r * 2.2) {
                          anchored.add(k);
                          q.push([nr, nc]);
                        }
                      }
                    }
                  }
                }
                let dropped = 0;
                for (let r = 0; r < st.rows; r++) {
                  for (let c = 0; c < st.cols; c++) {
                    if (st.grid[r][c] !== null && !anchored.has(`${r}-${c}`)) {
                      st.grid[r][c] = null;
                      dropped++;
                    }
                  }
                }
                st.score += cluster.length * 20 + dropped * 35;
                setScore(st.score);
                soundFX.success();
              }

              // Check win or overflow
              const remaining = st.grid.flat().filter((x) => x !== null).length;
              if (remaining === 0) {
                st.over = true;
                setStatus('won');
                soundFX.victory();
                recordGameResult({ gameId: 'bubble-shooter', mode, score: st.score + 500, unit: 'pts' });
              } else if (st.grid[st.rows - 1].some((x) => x !== null)) {
                st.over = true;
                setStatus('over');
                soundFX.error();
                recordGameResult({ gameId: 'bubble-shooter', mode, score: st.score, unit: 'pts' });
              }
            }
          }

          // Render
          ctx.fillStyle = '#0B1220';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Danger line
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(0, 368);
          ctx.lineTo(canvas.width, 368);
          ctx.stroke();
          ctx.setLineDash([]);

          // Aim guide
          ctx.strokeStyle = mode === 'Precision Aim' ? 'rgba(163, 230, 53, 0.7)' : 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(190, 410);
          ctx.lineTo(190 + Math.cos(st.aimAngle) * (mode === 'Precision Aim' ? 240 : 120), 410 + Math.sin(st.aimAngle) * (mode === 'Precision Aim' ? 240 : 120));
          ctx.stroke();
          ctx.setLineDash([]);

          // Grid bubbles
          for (let r = 0; r < st.rows; r++) {
            for (let c = 0; c < st.cols; c++) {
              const col = st.grid[r][c];
              if (col === null) continue;
              const p = cellPos(r, c, st.r);
              ctx.beginPath();
              ctx.arc(p.x, p.y, st.r - 1.5, 0, Math.PI * 2);
              ctx.fillStyle = BUBBLE_COLORS[col];
              ctx.fill();
              ctx.beginPath();
              ctx.arc(p.x - 5, p.y - 5, 4, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.4)';
              ctx.fill();
            }
          }

          // Active shot
          if (st.shot) {
            ctx.beginPath();
            ctx.arc(st.shot.x, st.shot.y, st.r - 1.5, 0, Math.PI * 2);
            ctx.fillStyle = BUBBLE_COLORS[st.shot.color];
            ctx.fill();
          }

          // Launcher bubble & next bubble
          ctx.beginPath();
          ctx.arc(190, 410, st.r, 0, Math.PI * 2);
          ctx.fillStyle = BUBBLE_COLORS[st.curColor];
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(255, 418, 11, 0, Math.PI * 2);
          ctx.fillStyle = BUBBLE_COLORS[st.nextColor];
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, recordGameResult]);

  const updateAim = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const angle = Math.atan2(y - 410, x - 190);
    st.aimAngle = Math.max(-Math.PI + 0.18, Math.min(-0.18, angle));
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Classic Arcade', 'Precision Aim'] as const).map((m) => (
            <button
              key={m}
              onClick={() => initGame(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
          <button onClick={() => initGame()} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Restart">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={380}
        height={440}
        onMouseMove={(e) => updateAim(e.clientX, e.clientY)}
        onClick={(e) => { updateAim(e.clientX, e.clientY); fire(); }}
        onTouchStart={(e) => { if (e.touches[0]) { updateAim(e.touches[0].clientX, e.touches[0].clientY); } }}
        onTouchEnd={() => fire()}
        className="w-full max-w-[380px] rounded-xl border border-slate-800 cursor-crosshair touch-none"
      />
      <div className="text-xs text-slate-400">Move pointer or touch to aim, click/release to shoot. Shots: {shots}</div>

      {(status === 'won' || status === 'over') && (
        <div className="w-full p-3 rounded-xl bg-slate-900 border border-lime-400/40 text-center">
          <div className="text-base font-extrabold text-white">
            {status === 'won' ? `Board Cleared! Score: ${score + 500}` : `Game Over Score: ${score}`}
          </div>
          <button onClick={() => initGame()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. BRICK BREAKER (Classic Paddle & Multi-Row Brick Canvas)
// ============================================================================
export const BrickBreaker: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Standard' | 'Fast Ball'>('Standard');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const stRef = useRef({
    paddleX: 165,
    paddleW: 90,
    ballX: 210,
    ballY: 310,
    vx: 3.4,
    vy: -3.6,
    bricks: [] as { x: number; y: number; w: number; h: number; hp: number; color: string }[],
    score: 0,
    lives: 3,
    level: 1,
    over: false,
    left: false,
    right: false,
  });

  const buildLevel = (lvl: number, speedMult: number) => {
    const colors = ['#F43F5E', '#FB923C', '#FBBF24', '#A3E635', '#38BDF8'];
    const bricks: { x: number; y: number; w: number; h: number; hp: number; color: string }[] = [];
    const cols = 8;
    const rows = Math.min(6, 4 + Math.floor(lvl / 2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: 16 + c * 49,
          y: 40 + r * 22,
          w: 44,
          h: 16,
          hp: r === 0 && lvl > 1 ? 2 : 1,
          color: colors[r % colors.length],
        });
      }
    }
    const st = stRef.current;
    st.bricks = bricks;
    st.ballX = 210;
    st.ballY = 300;
    const base = (3.4 + (lvl - 1) * 0.35) * speedMult;
    st.vx = base * (Math.random() > 0.5 ? 1 : -1);
    st.vy = -base;
  };

  const reset = useCallback((m: 'Standard' | 'Fast Ball' = mode) => {
    setMode(m);
    const st = stRef.current;
    st.paddleX = 165;
    st.score = 0;
    st.lives = 3;
    st.level = 1;
    st.over = false;
    buildLevel(1, m === 'Fast Ball' ? 1.28 : 1);
    setScore(0);
    setLives(3);
    setLevel(1);
    setPaused(false);
    setGameOver(false);
    soundFX.click();
  }, [mode]);

  useEffect(() => {
    reset(mode);
  }, []);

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
    let raf = 0;
    const tick = () => {
      const canvas = canvasRef.current;
      const st = stRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (!paused && !st.over) {
            if (st.left) st.paddleX = Math.max(8, st.paddleX - 6.5);
            if (st.right) st.paddleX = Math.min(canvas.width - st.paddleW - 8, st.paddleX + 6.5);
            st.ballX += st.vx;
            st.ballY += st.vy;

            if (st.ballX <= 7 || st.ballX >= canvas.width - 7) { st.vx *= -1; soundFX.tick(); }
            if (st.ballY <= 7) { st.vy *= -1; soundFX.tick(); }

            // Paddle collision
            if (st.ballY >= 352 && st.ballY <= 368 && st.ballX >= st.paddleX && st.ballX <= st.paddleX + st.paddleW && st.vy > 0) {
              const hitPos = (st.ballX - (st.paddleX + st.paddleW / 2)) / (st.paddleW / 2);
              const speed = Math.hypot(st.vx, st.vy);
              st.vx = hitPos * speed * 0.85;
              st.vy = -Math.sqrt(Math.max(4, speed * speed - st.vx * st.vx));
              soundFX.pop();
            }

            // Brick collision
            for (const b of st.bricks) {
              if (b.hp <= 0) continue;
              if (st.ballX + 7 >= b.x && st.ballX - 7 <= b.x + b.w && st.ballY + 7 >= b.y && st.ballY - 7 <= b.y + b.h) {
                b.hp -= 1;
                st.vy *= -1;
                st.score += b.hp === 0 ? 25 : 10;
                setScore(st.score);
                soundFX.pop();
                break;
              }
            }

            if (st.bricks.every((b) => b.hp <= 0)) {
              st.level += 1;
              setLevel(st.level);
              soundFX.victory();
              buildLevel(st.level, mode === 'Fast Ball' ? 1.28 : 1);
            }

            if (st.ballY > canvas.height + 10) {
              st.lives -= 1;
              setLives(st.lives);
              soundFX.error();
              if (st.lives <= 0) {
                st.over = true;
                setGameOver(true);
                recordGameResult({ gameId: 'brick-breaker', mode, score: st.score, unit: 'pts' });
              } else {
                st.ballX = st.paddleX + st.paddleW / 2;
                st.ballY = 300;
                st.vy = -Math.abs(st.vy);
              }
            }
          }

          ctx.fillStyle = '#0B1220';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          for (const b of st.bricks) {
            if (b.hp <= 0) continue;
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.w, b.h);
            if (b.hp > 1) {
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
            }
          }

          // Paddle
          ctx.fillStyle = '#A3E635';
          ctx.fillRect(st.paddleX, 358, st.paddleW, 12);

          // Ball
          ctx.beginPath();
          ctx.arc(st.ballX, st.ballY, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, mode, recordGameResult]);

  const movePaddle = (clientX: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    stRef.current.paddleX = Math.max(8, Math.min(c.width - stRef.current.paddleW - 8, x - stRef.current.paddleW / 2));
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['Standard', 'Fast Ball'] as const).map((m) => (
            <button
              key={m}
              onClick={() => reset(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs font-bold text-slate-300">
          <span>Lvl <strong className="text-sky-400">{level}</strong></span>
          <span>Lives: <strong className="text-rose-400">{'♥'.repeat(Math.max(0, lives))}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
          <button onClick={() => setPaused((p) => !p)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Pause">
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Restart">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={420}
        height={390}
        onMouseMove={(e) => movePaddle(e.clientX)}
        onTouchMove={(e) => { if (e.touches[0]) movePaddle(e.touches[0].clientX); }}
        className="w-full max-w-[420px] rounded-xl border border-slate-800 touch-none"
      />

      {gameOver && (
        <div className="w-full p-3 rounded-xl bg-slate-900 border border-lime-400/40 text-center">
          <div className="text-base font-extrabold text-white">Game Over Score: {score} (Level {level})</div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. WHACK-A-MOLE (3x3 Grid + Golden Bonus + Decoy Hazards)
// ============================================================================
type MoleType = 'none' | 'normal' | 'golden' | 'decoy';

export const WhackAMole: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Classic 45s' | 'Turbo 30s'>('Classic 45s');
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [holes, setHoles] = useState<MoleType[]>(Array(9).fill('none'));
  const scoreRef = useRef(0);

  const start = (m: 'Classic 45s' | 'Turbo 30s' = mode) => {
    setMode(m);
    setTimeLeft(m === 'Classic 45s' ? 45 : 30);
    setScore(0);
    scoreRef.current = 0;
    setStreak(0);
    setHoles(Array(9).fill('none'));
    setFinished(false);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setFinished(true);
          setHoles(Array(9).fill('none'));
          soundFX.victory();
          recordGameResult({ gameId: 'whack-a-mole', mode, score: scoreRef.current, unit: 'pts' });
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const intervalMs = mode === 'Turbo 30s' ? 520 : 680;
    const spawner = setInterval(() => {
      setHoles(() => {
        const next: MoleType[] = Array(9).fill('none');
        const count = Math.random() > 0.45 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * 9);
          const roll = Math.random();
          next[idx] = roll < 0.14 ? 'golden' : roll < 0.28 ? 'decoy' : 'normal';
        }
        return next;
      });
    }, intervalMs);

    return () => { clearInterval(timer); clearInterval(spawner); };
  }, [running, mode, recordGameResult]);

  const whack = (idx: number) => {
    if (!running) return;
    const type = holes[idx];
    if (type === 'none') return;
    setHoles((prev) => prev.map((v, i) => (i === idx ? 'none' : v)));
    if (type === 'decoy') {
      scoreRef.current = Math.max(0, scoreRef.current - 20);
      setScore(scoreRef.current);
      setStreak(0);
      soundFX.error();
    } else {
      const pts = type === 'golden' ? 35 : 10 + Math.min(15, streak * 2);
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setStreak((s) => s + 1);
      soundFX.pop();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Classic 45s', 'Turbo 30s'] as const).map((m) => (
            <button
              key={m}
              onClick={() => start(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm font-bold text-slate-300">
          <span>Time: <strong className={timeLeft <= 8 ? 'text-rose-400' : 'text-white'}>{timeLeft}s</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800 w-full max-w-[340px]">
        {holes.map((type, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => whack(idx)}
            className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center transition-all active:scale-95 ${
              type === 'golden'
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-lg shadow-amber-400/30'
                : type === 'decoy'
                  ? 'bg-rose-500 border-rose-300 text-white'
                  : type === 'normal'
                    ? 'bg-lime-400 border-lime-200 text-slate-950'
                    : 'bg-slate-950 border-slate-800 text-slate-600'
            }`}
          >
            <span className="text-2xl font-black">
              {type === 'golden' ? '★' : type === 'decoy' ? '✕' : type === 'normal' ? '●' : ''}
            </span>
            <span className="text-[11px] font-extrabold mt-0.5">
              {type === 'golden' ? '+35' : type === 'decoy' ? 'AVOID' : type === 'normal' ? 'BONK' : ''}
            </span>
          </button>
        ))}
      </div>

      {!running && (
        <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm hover:bg-lime-300">
          {finished ? `Final Score: ${score} Play Again` : 'Start Whack-a-Mole'}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. BALLOON POP (Rising Balloons + Special Gold & Freeze)
// ============================================================================
interface Balloon {
  id: number;
  x: number;
  y: number;
  speed: number;
  color: string;
  special?: 'gold' | 'star';
}

export const BalloonPop: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Party Mode' | 'Speed Pop'>('Party Mode');
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(40);
  const [score, setScore] = useState(0);
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const scoreRef = useRef(0);
  const idRef = useRef(1);

  const start = (m: 'Party Mode' | 'Speed Pop' = mode) => {
    setMode(m);
    setTimeLeft(m === 'Speed Pop' ? 30 : 40);
    setScore(0);
    scoreRef.current = 0;
    setBalloons([]);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running) return;
    const colors = ['bg-rose-400', 'bg-sky-400', 'bg-lime-400', 'bg-violet-400', 'bg-amber-400'];
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundFX.victory();
          recordGameResult({ gameId: 'balloon-pop', mode, score: scoreRef.current, unit: 'pts' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const frame = setInterval(() => {
      setBalloons((prev) => {
        const moved = prev
          .map((b) => ({ ...b, y: b.y - b.speed }))
          .filter((b) => b.y > -12);
        if (moved.length < (mode === 'Speed Pop' ? 11 : 8) && Math.random() < 0.35) {
          const special = Math.random() < 0.14 ? 'gold' : undefined;
          moved.push({
            id: idRef.current++,
            x: 8 + Math.random() * 82,
            y: 105,
            speed: (mode === 'Speed Pop' ? 2.5 : 1.7) + Math.random() * 1.4,
            color: special ? 'bg-amber-300 ring-2 ring-white' : colors[Math.floor(Math.random() * colors.length)],
            special,
          });
        }
        return moved;
      });
    }, 50);

    return () => { clearInterval(t); clearInterval(frame); };
  }, [running, mode, recordGameResult]);

  const pop = (b: Balloon) => {
    setBalloons((prev) => prev.filter((item) => item.id !== b.id));
    scoreRef.current += b.special === 'gold' ? 30 : 10;
    setScore(scoreRef.current);
    soundFX.pop();
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Party Mode', 'Speed Pop'] as const).map((m) => (
            <button
              key={m}
              onClick={() => start(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm font-bold text-slate-300">
          <span>Time: <strong className="text-white">{timeLeft}s</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative w-full h-80 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 overflow-hidden">
        {balloons.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => pop(b)}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-12 h-14 rounded-full ${b.color} shadow-lg flex items-center justify-center text-slate-950 font-black text-xs transition-transform active:scale-125`}
          >
            {b.special === 'gold' ? '+30' : ''}
          </button>
        ))}
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Score: {score} pts</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Pop Again' : 'Start Balloon Pop'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. FRUIT SLICE (Canvas Arc-Tossing Slicer with Trail & Combos)
// ============================================================================
interface TossItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  bomb: boolean;
  sliced: boolean;
}

export const FruitSlice: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'Classic (3 Lives)' | 'Zen 60s (No Bombs)'>('Classic (3 Lives)');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(false);

  const stRef = useRef({
    items: [] as TossItem[],
    trail: [] as { x: number; y: number; life: number }[],
    slicing: false,
    score: 0,
    lives: 3,
    spawnTick: 0,
    over: false,
  });

  const start = (m: 'Classic (3 Lives)' | 'Zen 60s (No Bombs)' = mode) => {
    setMode(m);
    stRef.current = { items: [], trail: [], slicing: false, score: 0, lives: 3, spawnTick: 0, over: false };
    setScore(0);
    setLives(3);
    setTimeLeft(60);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running || mode !== 'Zen 60s (No Bombs)') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stRef.current.over = true;
          setRunning(false);
          soundFX.victory();
          recordGameResult({ gameId: 'fruit-slice', mode, score: stRef.current.score, unit: 'pts' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, mode, recordGameResult]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const fruitColors = ['#A3E635', '#FB7185', '#FBBF24', '#FB923C', '#C084FC'];

    const loop = () => {
      const canvas = canvasRef.current;
      const st = stRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          st.spawnTick++;
          if (st.spawnTick % 46 === 0) {
            const count = Math.random() > 0.5 ? 2 : 1;
            for (let i = 0; i < count; i++) {
              const isBomb = mode === 'Classic (3 Lives)' && Math.random() < 0.17;
              st.items.push({
                x: 60 + Math.random() * (canvas.width - 120),
                y: canvas.height + 20,
                vx: (Math.random() - 0.5) * 4.2,
                vy: -(9.5 + Math.random() * 2.8),
                r: isBomb ? 20 : 22,
                color: isBomb ? '#1E293B' : fruitColors[Math.floor(Math.random() * fruitColors.length)],
                bomb: isBomb,
                sliced: false,
              });
            }
          }

          ctx.fillStyle = '#0B1220';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const nextItems: TossItem[] = [];
          for (const it of st.items) {
            it.x += it.vx;
            it.y += it.vy;
            it.vy += 0.24;

            if (!it.sliced) {
              ctx.beginPath();
              ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
              ctx.fillStyle = it.color;
              ctx.fill();
              if (it.bomb) {
                ctx.strokeStyle = '#F43F5E';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.fillStyle = '#F43F5E';
                ctx.font = 'bold 16px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('✕', it.x, it.y + 6);
              } else {
                ctx.beginPath();
                ctx.arc(it.x - 6, it.y - 6, 5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                ctx.fill();
              }
            }

            if (it.y > canvas.height + 40 && it.vy > 0) {
              if (!it.sliced && !it.bomb && mode === 'Classic (3 Lives)') {
                st.lives -= 1;
                setLives(st.lives);
                soundFX.error();
                if (st.lives <= 0) {
                  st.over = true;
                  setRunning(false);
                  recordGameResult({ gameId: 'fruit-slice', mode, score: st.score, unit: 'pts' });
                }
              }
            } else if (!it.sliced) {
              nextItems.push(it);
            }
          }
          st.items = nextItems;

          // Draw slice trail
          st.trail = st.trail.map((p) => ({ ...p, life: p.life - 1 })).filter((p) => p.life > 0);
          if (st.trail.length > 1) {
            ctx.strokeStyle = '#A3E635';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            st.trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.stroke();
          }
        }
      }
      if (!stRef.current.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  const handleSlicePoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const st = stRef.current;
    if (!canvas || !running || st.over) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    st.trail.push({ x, y, life: 10 });
    let slicedNow = 0;
    for (const it of st.items) {
      if (!it.sliced && Math.hypot(it.x - x, it.y - y) <= it.r + 10) {
        it.sliced = true;
        if (it.bomb) {
          st.over = true;
          setRunning(false);
          soundFX.error();
          recordGameResult({ gameId: 'fruit-slice', mode, score: st.score, unit: 'pts' });
          return;
        }
        slicedNow++;
      }
    }
    if (slicedNow > 0) {
      st.score += slicedNow * 15 + (slicedNow > 1 ? 20 : 0);
      setScore(st.score);
      soundFX.pop();
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['Classic (3 Lives)', 'Zen 60s (No Bombs)'] as const).map((m) => (
            <button
              key={m}
              onClick={() => start(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          {mode === 'Classic (3 Lives)' ? (
            <span>Lives: <strong className="text-rose-400">{'♥'.repeat(Math.max(0, lives))}</strong></span>
          ) : (
            <span>Time: <strong className="text-white">{timeLeft}s</strong></span>
          )}
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative w-full">
        <canvas
          ref={canvasRef}
          width={460}
          height={340}
          onMouseDown={(e) => { stRef.current.slicing = true; handleSlicePoint(e.clientX, e.clientY); }}
          onMouseMove={(e) => { if (stRef.current.slicing) handleSlicePoint(e.clientX, e.clientY); }}
          onMouseUp={() => { stRef.current.slicing = false; }}
          onMouseLeave={() => { stRef.current.slicing = false; }}
          onTouchStart={(e) => { stRef.current.slicing = true; if (e.touches[0]) handleSlicePoint(e.touches[0].clientX, e.touches[0].clientY); }}
          onTouchMove={(e) => { if (e.touches[0]) handleSlicePoint(e.touches[0].clientX, e.touches[0].clientY); }}
          onTouchEnd={() => { stRef.current.slicing = false; }}
          className="w-full rounded-xl border border-slate-800 cursor-crosshair touch-none"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            {score > 0 && <div className="text-xl font-extrabold text-lime-400">Final Score: {score} pts</div>}
            <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
              {score > 0 ? 'Slice Again' : 'Start Fruit Slice'}
            </button>
          </div>
        )}
      </div>
      <div className="text-xs text-slate-400">Click and drag (or swipe) across rising fruit. Avoid red X bombs in Classic mode.</div>
    </div>
  );
};
