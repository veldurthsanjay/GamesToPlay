import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const GRID = 20;
type SpeedMode = 'Relaxed' | 'Classic' | 'Turbo';
type BoardTheme = 'Lime' | 'Cyan' | 'Amber';

interface Point {
  x: number;
  y: number;
}

const SPEED_MS: Record<SpeedMode, number> = {
  Relaxed: 145,
  Classic: 105,
  Turbo: 72,
};

const THEME_COLORS: Record<BoardTheme, { head: string; body: string; food: string }> = {
  Lime: { head: '#BEF264', body: '#84CC16', food: '#EF4444' },
  Cyan: { head: '#67E8F9', body: '#06B6D4', food: '#F59E0B' },
  Amber: { head: '#FDE047', body: '#F59E0B', food: '#22C55E' },
};

function spawnFood(snake: Point[]): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const open: Point[] = [];
  for (let x = 0; x < GRID; x++) {
    for (let y = 0; y < GRID; y++) {
      if (!occupied.has(`${x},${y}`)) open.push({ x, y });
    }
  }
  return open.length > 0 ? open[Math.floor(Math.random() * open.length)] : { x: 0, y: 0 };
}

export const SnakeGame: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [speedMode, setSpeedMode] = useState<SpeedMode>('Classic');
  const [theme, setTheme] = useState<BoardTheme>('Lime');
  const [wrapWalls, setWrapWalls] = useState(false);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [score, setScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const queueRef = useRef<Point[]>([]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const scoreRef = useRef(0);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const best = getBestScore('snake-game', speedMode);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const logicalSize = 400;
    if (canvas.width !== logicalSize * dpr) {
      canvas.width = logicalSize * dpr;
      canvas.height = logicalSize * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = logicalSize / GRID;
    ctx.fillStyle = '#0D1321';
    ctx.fillRect(0, 0, logicalSize, logicalSize);

    // Subtle grid
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, logicalSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(logicalSize, i * cell);
      ctx.stroke();
    }

    const palette = THEME_COLORS[theme];

    // Food
    const f = foodRef.current;
    ctx.fillStyle = palette.food;
    ctx.beginPath();
    ctx.arc(f.x * cell + cell / 2, f.y * cell + cell / 2, cell * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    snakeRef.current.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? palette.head : palette.body;
      const pad = idx === 0 ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(seg.x * cell + pad, seg.y * cell + pad, cell - pad * 2, cell - pad * 2, 4);
      ctx.fill();
    });
  }, [theme]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const startGame = useCallback(() => {
    const initial: Point[] = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    snakeRef.current = initial;
    dirRef.current = { x: 1, y: 0 };
    queueRef.current = [];
    foodRef.current = spawnFood(initial);
    scoreRef.current = 0;
    setScore(0);
    setStatus('playing');
    drawCanvas();
  }, [drawCanvas]);

  const enqueueDirection = useCallback((next: Point) => {
    const last = queueRef.current.length > 0 ? queueRef.current[queueRef.current.length - 1] : dirRef.current;
    // Prevent 180-degree reversal
    if (last.x + next.x === 0 && last.y + next.y === 0) return;
    if (last.x === next.x && last.y === next.y) return;
    if (queueRef.current.length < 2) {
      queueRef.current.push(next);
    }
  }, []);

  // Auto-pause on tab hide
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && status === 'playing') {
        setStatus('paused');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [status]);

  // Game loop using requestAnimationFrame with fixed timestep
  useEffect(() => {
    if (status !== 'playing') return;
    let rafId = 0;
    let lastTick = performance.now();
    const interval = SPEED_MS[speedMode];

    const loop = (now: number) => {
      if (now - lastTick >= interval) {
        lastTick = now;

        if (queueRef.current.length > 0) {
          dirRef.current = queueRef.current.shift()!;
        }

        const head = snakeRef.current[0];
        let nx = head.x + dirRef.current.x;
        let ny = head.y + dirRef.current.y;

        if (wrapWalls) {
          nx = (nx + GRID) % GRID;
          ny = (ny + GRID) % GRID;
        } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
          soundFX.error();
          setStatus('gameover');
          if (scoreRef.current > 0) {
            recordGameResult({
              gameId: 'snake-game',
              mode: speedMode,
              score: scoreRef.current,
              unit: 'pts',
            });
          }
          return;
        }

        const ateFood = nx === foodRef.current.x && ny === foodRef.current.y;
        const bodyToCheck = ateFood ? snakeRef.current : snakeRef.current.slice(0, -1);

        if (bodyToCheck.some((seg) => seg.x === nx && seg.y === ny)) {
          soundFX.error();
          setStatus('gameover');
          if (scoreRef.current > 0) {
            recordGameResult({
              gameId: 'snake-game',
              mode: speedMode,
              score: scoreRef.current,
              unit: 'pts',
            });
          }
          return;
        }

        const nextSnake = [{ x: nx, y: ny }, ...snakeRef.current];
        if (!ateFood) {
          nextSnake.pop();
        } else {
          soundFX.pop();
          const pts = speedMode === 'Turbo' ? 15 : 10;
          scoreRef.current += pts;
          setScore(scoreRef.current);
          foodRef.current = spawnFood(nextSnake);
        }

        snakeRef.current = nextSnake;
        drawCanvas();
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [status, speedMode, wrapWalls, drawCanvas, recordGameResult]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === ' ') {
        if (status === 'playing') setStatus('paused');
        else if (status === 'paused') setStatus('playing');
        else if (status === 'idle' || status === 'gameover') startGame();
        return;
      }
      if (status !== 'playing') return;
      if (k === 'arrowup' || k === 'w') enqueueDirection({ x: 0, y: -1 });
      else if (k === 'arrowdown' || k === 's') enqueueDirection({ x: 0, y: 1 });
      else if (k === 'arrowleft' || k === 'a') enqueueDirection({ x: -1, y: 0 });
      else if (k === 'arrowright' || k === 'd') enqueueDirection({ x: 1, y: 0 });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, enqueueDirection, startGame]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {(['Relaxed', 'Classic', 'Turbo'] as SpeedMode[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeedMode(s)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  speedMode === s ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {(['Lime', 'Cyan', 'Amber'] as BoardTheme[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  theme === t ? 'bg-[var(--bg-surface)] text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setWrapWalls((w) => !w)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            Walls: {wrapWalls ? 'Wrap' : 'Solid'}
          </button>
        </div>

        <div className="flex items-center gap-4 font-mono text-sm tabular-nums">
          <span>Score: <strong className="text-lg text-[var(--accent)]">{score}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? best.score : ''}</strong></span>
          {status === 'playing' || status === 'paused' ? (
            <button
              type="button"
              onClick={() => setStatus((s) => (s === 'playing' ? 'paused' : 'playing'))}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-sans text-xs font-medium"
            >
              {status === 'playing' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {status === 'playing' ? 'Pause' : 'Resume'}
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-center">
        <div
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchRef.current || status !== 'playing') return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchRef.current.x;
            const dy = t.clientY - touchRef.current.y;
            touchRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) enqueueDirection(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
            else enqueueDirection(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
          }}
          className="relative aspect-square w-full max-w-[400px] overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[#0D1321] touch-none"
        >
          <canvas ref={canvasRef} className="h-full w-full block" />

          {status !== 'playing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0D1321]/85 p-6 text-center backdrop-blur-xs">
              <h2 className="font-display text-2xl font-bold text-white">
                {status === 'idle' ? 'Classic Snake' : status === 'paused' ? 'Paused' : `Game Over · ${score} pts`}
              </h2>
              <p className="mt-1.5 text-xs text-slate-300">
                Use Arrow keys, WASD, or swipe controls
              </p>
              <button
                type="button"
                onClick={() => (status === 'paused' ? setStatus('playing') : startGame())}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#A3E635] px-6 py-2.5 text-sm font-semibold text-[#0D1321]"
              >
                {status === 'paused' ? <Play className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                {status === 'paused' ? 'Resume' : status === 'idle' ? 'Start Game' : 'Play Again'}
              </button>
            </div>
          )}
        </div>

        {/* Touch D-Pad */}
        <div className="mt-4 flex flex-col items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => enqueueDirection({ x: 0, y: -1 })}
            aria-label="Turn Up"
            className="flex h-12 w-16 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] active:bg-[var(--accent)] active:text-[var(--accent-fg)]"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => enqueueDirection({ x: -1, y: 0 })}
              aria-label="Turn Left"
              className="flex h-12 w-16 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] active:bg-[var(--accent)] active:text-[var(--accent-fg)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => enqueueDirection({ x: 0, y: 1 })}
              aria-label="Turn Down"
              className="flex h-12 w-16 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] active:bg-[var(--accent)] active:text-[var(--accent-fg)]"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => enqueueDirection({ x: 1, y: 0 })}
              aria-label="Turn Right"
              className="flex h-12 w-16 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] active:bg-[var(--accent)] active:text-[var(--accent-fg)]"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SnakeGame;
