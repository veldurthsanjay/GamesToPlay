import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Download, Eraser, Trash2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const PALETTE = ['#A3E635', '#38BDF8', '#FB7185', '#FBBF24', '#A78BFA', '#FB923C', '#2DD4BF', '#FFFFFF', '#0F172A'];

// ============================================================================
// 1. PIXEL ART STUDIO (16x16 / 24x24 Sprite Editor with Mirror & PNG Export)
// ============================================================================
export const PixelArtStudio: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [size, setSize] = useState<16 | 24>(16);
  const [pixels, setPixels] = useState<string[]>(() => Array(16 * 16).fill(''));
  const [color, setColor] = useState('#A3E635');
  const [erasing, setErasing] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [drawing, setDrawing] = useState(false);

  const reset = (s: 16 | 24 = size) => {
    setSize(s);
    setPixels(Array(s * s).fill(''));
    soundFX.click();
  };

  const paint = (idx: number) => {
    setPixels((prev) => {
      const next = [...prev];
      const val = erasing ? '' : color;
      next[idx] = val;
      if (mirror) {
        const r = Math.floor(idx / size);
        const c = idx % size;
        next[r * size + (size - 1 - c)] = val;
      }
      return next;
    });
  };

  const exportPng = () => {
    const c = document.createElement('canvas');
    c.width = size * 16;
    c.height = size * 16;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, c.width, c.height);
    pixels.forEach((p, idx) => {
      if (!p) return;
      ctx.fillStyle = p;
      ctx.fillRect((idx % size) * 16, Math.floor(idx / size) * 16, 16, 16);
    });
    const link = document.createElement('a');
    link.download = `pixel-art-${size}x${size}.png`;
    link.href = c.toDataURL('image/png');
    link.click();
    const painted = pixels.filter(Boolean).length;
    recordGameResult({ gameId: 'pixel-art-studio', mode: `${size}×${size} Sprite`, score: painted, unit: 'pixels' });
    soundFX.success();
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none" onMouseUp={() => setDrawing(false)}>
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {([16, 24] as const).map((s) => (
            <button key={s} onClick={() => reset(s)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${size === s ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{s}×{s}</button>
          ))}
          <button onClick={() => setMirror((m) => !m)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${mirror ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>Mirror</button>
        </div>
        <div className="flex gap-1.5">
          <button onClick={() => setErasing((e) => !e)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${erasing ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'}`}><Eraser className="w-3.5 h-3.5" /> Erase</button>
          <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-slate-200" aria-label="Clear"><Trash2 className="w-4 h-4" /></button>
          <button onClick={exportPng} className="px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs flex items-center gap-1"><Download className="w-3.5 h-3.5" /> PNG</button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {PALETTE.map((col) => (
          <button
            key={col}
            onClick={() => { setColor(col); setErasing(false); soundFX.tick(); }}
            style={{ backgroundColor: col }}
            className={`w-7 h-7 rounded-lg border-2 ${!erasing && color === col ? 'border-white scale-110' : 'border-slate-700'}`}
            aria-label={`Color ${col}`}
          />
        ))}
      </div>

      <div
        className="grid bg-slate-950 p-1.5 rounded-xl border border-slate-800 w-full max-w-[360px] aspect-square touch-none"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {pixels.map((bg, idx) => (
          <div
            key={idx}
            onMouseDown={() => { setDrawing(true); paint(idx); }}
            onMouseEnter={() => { if (drawing) paint(idx); }}
            onClick={() => paint(idx)}
            style={{ backgroundColor: bg || undefined }}
            className={`border-[0.5px] border-slate-800/40 cursor-crosshair ${!bg ? 'bg-slate-900/60' : ''}`}
          />
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 2. FREE SKETCH PAD (Smooth Canvas Drawing Board with Brush Sizes & Export)
// ============================================================================
export const FreeSketchPad: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paper, setPaper] = useState<'Dark Canvas' | 'White Paper'>('Dark Canvas');
  const [color, setColor] = useState('#A3E635');
  const [brush, setBrush] = useState(5);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  const clearCanvas = useCallback((p = paper) => {
    setPaper(p);
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = p === 'Dark Canvas' ? '#0B1220' : '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
    soundFX.click();
  }, [paper]);

  useEffect(() => { clearCanvas(paper); }, []);

  const getPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * c.width, y: ((clientY - r.top) / r.height) * c.height };
  };

  const strokeTo = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c || !drawingRef.current) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pt = getPt(clientX, clientY);
    const prev = lastRef.current || pt;
    ctx.strokeStyle = color;
    ctx.lineWidth = brush;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastRef.current = pt;
  };

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement('a');
    a.download = 'gamestoplay-sketch.png';
    a.href = c.toDataURL('image/png');
    a.click();
    soundFX.success();
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['Dark Canvas', 'White Paper'] as const).map((p) => (
            <button key={p} onClick={() => clearCanvas(p)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${paper === p ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{p}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="range" min={2} max={24} value={brush} onChange={(e) => setBrush(Number(e.target.value))} className="w-20 accent-lime-400" aria-label="Brush size" />
          <button onClick={() => clearCanvas(paper)} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Clear"><Trash2 className="w-4 h-4" /></button>
          <button onClick={download} className="px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs flex items-center gap-1"><Download className="w-3.5 h-3.5" /> PNG</button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {PALETTE.map((col) => (
          <button key={col} onClick={() => setColor(col)} style={{ backgroundColor: col }} className={`w-7 h-7 rounded-full border-2 ${color === col ? 'border-white scale-110' : 'border-slate-700'}`} aria-label={col} />
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={340}
        onMouseDown={(e) => { drawingRef.current = true; lastRef.current = getPt(e.clientX, e.clientY); strokeTo(e.clientX, e.clientY); }}
        onMouseMove={(e) => strokeTo(e.clientX, e.clientY)}
        onMouseUp={() => { drawingRef.current = false; lastRef.current = null; }}
        onMouseLeave={() => { drawingRef.current = false; lastRef.current = null; }}
        onTouchStart={(e) => { if (e.touches[0]) { drawingRef.current = true; lastRef.current = getPt(e.touches[0].clientX, e.touches[0].clientY); } }}
        onTouchMove={(e) => { if (e.touches[0]) strokeTo(e.touches[0].clientX, e.touches[0].clientY); }}
        onTouchEnd={() => { drawingRef.current = false; lastRef.current = null; }}
        className="w-full rounded-xl border border-slate-700 cursor-crosshair touch-none"
      />
    </div>
  );
};

// ============================================================================
// 3. MANDALA COLORING (Tap-to-Fill Symmetrical Geometric Mandalas)
// ============================================================================
const MANDALA_THEMES = ['Lotus Mandala', 'Starburst', 'Sunburst Rangoli', 'Geometric Bloom'] as const;

export const MandalaColoring: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [theme, setTheme] = useState<typeof MANDALA_THEMES[number]>('Lotus Mandala');
  const [color, setColor] = useState('#A3E635');
  const [fills, setFills] = useState<Record<string, string>>({});

  const reset = (t = theme) => {
    setTheme(t);
    setFills({});
    soundFX.click();
  };

  const paintRegion = (id: string) => {
    const next = { ...fills, [id]: color };
    setFills(next);
    soundFX.pop();
    const count = Object.keys(next).length;
    if (count === 12 || count === 24) {
      recordGameResult({ gameId: 'mandala-coloring', mode: theme, score: count, unit: 'petals' });
    }
  };

  const petals = theme === 'Starburst' ? 12 : theme === 'Sunburst Rangoli' ? 16 : 8;

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {MANDALA_THEMES.map((t) => (
          <button key={t} onClick={() => reset(t)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${theme === t ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{t}</button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {PALETTE.slice(0, 8).map((col) => (
          <button key={col} onClick={() => { setColor(col); soundFX.tick(); }} style={{ backgroundColor: col }} className={`w-7 h-7 rounded-full border-2 ${color === col ? 'border-white scale-110' : 'border-slate-700'}`} />
        ))}
        <button onClick={() => reset()} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
      </div>

      <svg viewBox="0 0 300 300" className="w-full max-w-[330px] aspect-square rounded-2xl bg-slate-950 border border-slate-800 p-2">
        <circle cx="150" cy="150" r="136" fill={fills['bg-ring'] || '#0F172A'} stroke="#475569" strokeWidth="2" className="cursor-pointer" onClick={() => paintRegion('bg-ring')} />
        {Array.from({ length: petals }).map((_, i) => {
          const deg = (360 / petals) * i;
          return (
            <g key={`outer-${i}`} transform={`rotate(${deg} 150 150)`}>
              <path
                d="M150 150 Q125 65 150 22 Q175 65 150 150 Z"
                fill={fills[`outer-${i}`] || '#1E293B'}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors"
                onClick={() => paintRegion(`outer-${i}`)}
              />
              <ellipse
                cx="150"
                cy="95"
                rx="13"
                ry="26"
                fill={fills[`mid-${i}`] || '#0F172A'}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => paintRegion(`mid-${i}`)}
              />
              <circle
                cx="150"
                cy="48"
                r="8"
                fill={fills[`tip-${i}`] || '#334155'}
                stroke="#94A3B8"
                strokeWidth="1.2"
                className="cursor-pointer"
                onClick={() => paintRegion(`tip-${i}`)}
              />
            </g>
          );
        })}
        <circle cx="150" cy="150" r="30" fill={fills['center-outer'] || '#1E293B'} stroke="#CBD5E1" strokeWidth="2" className="cursor-pointer" onClick={() => paintRegion('center-outer')} />
        <circle cx="150" cy="150" r="14" fill={fills['center-inner'] || '#334155'} stroke="#CBD5E1" strokeWidth="2" className="cursor-pointer" onClick={() => paintRegion('center-inner')} />
      </svg>
    </div>
  );
};

// ============================================================================
// 4. COLOR BY NUMBER (5 Pixel Art Templates Match Palette # to Cells)
// ============================================================================
const CBN_COLORS: Record<number, string> = { 1: '#0F172A', 2: '#A3E635', 3: '#38BDF8', 4: '#FB7185', 5: '#FBBF24' };
const CBN_TEMPLATES: { name: string; grid: number[][] }[] = [
  {
    name: 'Rocket',
    grid: [
      [1,1,1,4,1,1,1],
      [1,1,4,4,4,1,1],
      [1,1,2,3,2,1,1],
      [1,1,2,2,2,1,1],
      [1,4,2,2,2,4,1],
      [4,4,2,2,2,4,4],
      [1,1,5,1,5,1,1],
    ],
  },
  {
    name: 'Heart Gem',
    grid: [
      [1,4,4,1,4,4,1],
      [4,4,4,4,4,4,4],
      [4,4,5,4,4,4,4],
      [1,4,4,4,4,4,1],
      [1,1,4,4,4,1,1],
      [1,1,1,4,1,1,1],
      [1,1,1,1,1,1,1],
    ],
  },
  {
    name: 'Trophy',
    grid: [
      [1,5,5,5,5,5,1],
      [5,5,5,5,5,5,5],
      [1,5,5,5,5,5,1],
      [1,1,5,5,5,1,1],
      [1,1,1,5,1,1,1],
      [1,1,2,2,2,1,1],
      [1,2,2,2,2,2,1],
    ],
  },
];

export const ColorByNumber: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [tIdx, setTIdx] = useState(0);
  const tmpl = CBN_TEMPLATES[tIdx];
  const [selectedNum, setSelectedNum] = useState(2);
  const [painted, setPainted] = useState<boolean[][]>(() => Array.from({ length: 7 }, () => Array(7).fill(false)));
  const [done, setDone] = useState(false);

  const load = (idx: number) => {
    setTIdx(idx);
    setPainted(Array.from({ length: 7 }, () => Array(7).fill(false)));
    setDone(false);
    soundFX.click();
  };

  const tap = (r: number, c: number) => {
    if (painted[r][c]) return;
    if (tmpl.grid[r][c] !== selectedNum) { soundFX.error(); return; }
    const next = painted.map((row) => [...row]);
    next[r][c] = true;
    setPainted(next);
    soundFX.pop();
    if (next.every((row) => row.every(Boolean))) {
      setDone(true);
      soundFX.victory();
      recordGameResult({ gameId: 'color-by-number', mode: tmpl.name, score: 1, unit: 'artworks' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex gap-1.5">
        {CBN_TEMPLATES.map((t, i) => (
          <button key={t.name} onClick={() => load(i)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${tIdx === i ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{t.name}</button>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 p-2.5 rounded-2xl bg-slate-950 border border-slate-800 w-full max-w-[330px] aspect-square">
        {tmpl.grid.map((row, r) =>
          row.map((num, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => tap(r, c)}
              style={{ backgroundColor: painted[r][c] ? CBN_COLORS[num] : undefined }}
              className={`rounded-md font-extrabold text-xs flex items-center justify-center border transition-colors ${
                painted[r][c] ? 'border-transparent text-transparent' : num === selectedNum ? 'bg-slate-800 border-lime-400/60 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {num}
            </button>
          ))
        )}
      </div>

      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => { setSelectedNum(n); soundFX.tick(); }}
            style={{ backgroundColor: CBN_COLORS[n] }}
            className={`w-11 h-11 rounded-xl font-black text-sm border-2 ${n === 1 ? 'text-white' : 'text-slate-950'} ${selectedNum === n ? 'border-white scale-110' : 'border-slate-700'}`}
          >
            {n}
          </button>
        ))}
      </div>

      {done && <div className="text-base font-extrabold text-lime-400">Artwork Complete: {tmpl.name}!</div>}
    </div>
  );
};

// ============================================================================
// 5. ZEN SAND GARDEN (Relaxing Raked Sand Canvas & Zen Stones)
// ============================================================================
export const ZenSandGarden: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'Fine Rake' | 'Wide Rake' | 'Place Stones'>('Fine Rake');
  const dragging = useRef(false);

  const resetSand = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#D6C7AE';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(130, 110, 82, 0.25)';
    for (let y = 10; y < c.height; y += 12) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke();
    }
    soundFX.click();
  }, []);

  useEffect(() => { resetSand(); }, [resetSand]);

  const applyAt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * c.width;
    const y = ((clientY - r.top) / r.height) * c.height;

    if (tool === 'Place Stones') {
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 16, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.stroke();
      soundFX.pop();
      return;
    }

    const tines = tool === 'Fine Rake' ? [-10, -5, 0, 5, 10] : [-18, -9, 0, 9, 18];
    tines.forEach((off) => {
      ctx.beginPath();
      ctx.arc(x, y + off, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(115, 95, 68, 0.45)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y + off - 2, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.45)';
      ctx.fill();
    });
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['Fine Rake', 'Wide Rake', 'Place Stones'] as const).map((t) => (
            <button key={t} onClick={() => setTool(t)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${tool === t ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{t}</button>
          ))}
        </div>
        <button onClick={resetSand} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Smooth Sand</button>
      </div>

      <canvas
        ref={canvasRef}
        width={500}
        height={320}
        onMouseDown={(e) => { dragging.current = true; applyAt(e.clientX, e.clientY); }}
        onMouseMove={(e) => { if (dragging.current && tool !== 'Place Stones') applyAt(e.clientX, e.clientY); }}
        onMouseUp={() => { dragging.current = false; }}
        onMouseLeave={() => { dragging.current = false; }}
        onTouchStart={(e) => { if (e.touches[0]) { dragging.current = true; applyAt(e.touches[0].clientX, e.touches[0].clientY); } }}
        onTouchMove={(e) => { if (dragging.current && tool !== 'Place Stones' && e.touches[0]) applyAt(e.touches[0].clientX, e.touches[0].clientY); }}
        onTouchEnd={() => { dragging.current = false; }}
        className="w-full rounded-2xl border-4 border-amber-950/80 shadow-inner cursor-pointer touch-none"
      />
    </div>
  );
};

// ============================================================================
// 6. BUBBLE WRAP POP (Tactile Relaxed Sheet & 30s Pop Frenzy)
// ============================================================================
export const BubbleWrapPop: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Relaxed Sheet' | '30s Pop Frenzy'>('Relaxed Sheet');
  const [popped, setPopped] = useState<boolean[]>(() => Array(48).fill(false));
  const [total, setTotal] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [active, setActive] = useState(false);
  const totalRef = useRef(0);

  const reset = (m = mode) => {
    setMode(m);
    setPopped(Array(48).fill(false));
    setTotal(0);
    totalRef.current = 0;
    setTimeLeft(30);
    setActive(m === '30s Pop Frenzy');
    soundFX.click();
  };

  useEffect(() => {
    if (!active || mode !== '30s Pop Frenzy') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setActive(false);
          soundFX.victory();
          recordGameResult({ gameId: 'bubble-wrap-pop', mode, score: totalRef.current, unit: 'pops' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [active, mode, recordGameResult]);

  const popAt = (idx: number) => {
    if (mode === '30s Pop Frenzy' && !active) return;
    if (popped[idx]) return;
    const next = [...popped];
    next[idx] = true;
    totalRef.current += 1;
    setTotal(totalRef.current);
    soundFX.pop();
    if (next.every(Boolean)) {
      soundFX.success();
      setTimeout(() => setPopped(Array(48).fill(false)), 250);
    } else {
      setPopped(next);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Relaxed Sheet', '30s Pop Frenzy'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          {mode === '30s Pop Frenzy' && <span>Time: <strong className="text-white">{timeLeft}s</strong></span>}
          <span>Popped: <strong className="text-lime-400">{total}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 p-4 rounded-2xl bg-slate-900 border border-slate-800 w-full">
        {popped.map((isPop, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => popAt(idx)}
            className={`aspect-square rounded-full transition-all duration-150 border ${
              isPop
                ? 'bg-slate-950 border-slate-800 scale-90 opacity-45'
                : 'bg-gradient-to-br from-sky-300/60 to-sky-500/30 border-sky-300/60 shadow-inner hover:scale-105 active:scale-75'
            }`}
            aria-label={`Bubble ${idx + 1}`}
          />
        ))}
      </div>

      <button onClick={() => reset()} className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Fresh Bubble Sheet
      </button>
    </div>
  );
};

// ============================================================================
// 7. BREATHING RHYTHM (Box 4-4-4-4, Calm 4-7-8, Coherent 5-5 Pacer)
// ============================================================================
const BREATH_MODES = {
  'Box (4-4-4-4)': [
    { label: 'Inhale', sec: 4, scale: 1.35 },
    { label: 'Hold', sec: 4, scale: 1.35 },
    { label: 'Exhale', sec: 4, scale: 0.78 },
    { label: 'Hold', sec: 4, scale: 0.78 },
  ],
  'Calm (4-7-8)': [
    { label: 'Inhale', sec: 4, scale: 1.35 },
    { label: 'Hold', sec: 7, scale: 1.35 },
    { label: 'Exhale Slowly', sec: 8, scale: 0.75 },
  ],
  'Coherent (5-5)': [
    { label: 'Inhale', sec: 5, scale: 1.35 },
    { label: 'Exhale', sec: 5, scale: 0.78 },
  ],
};

export const BreathingRhythm: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<keyof typeof BREATH_MODES>('Box (4-4-4-4)');
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [count, setCount] = useState(4);
  const [cycles, setCycles] = useState(0);

  const steps = BREATH_MODES[mode];
  const cur = steps[stepIdx % steps.length];

  const selectMode = (m: keyof typeof BREATH_MODES) => {
    setMode(m);
    setRunning(false);
    setStepIdx(0);
    setCount(BREATH_MODES[m][0].sec);
    setCycles(0);
  };

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      setCount((c) => {
        if (c <= 1) {
          const nextIdx = (stepIdx + 1) % steps.length;
          setStepIdx(nextIdx);
          if (nextIdx === 0) {
            const nc = cycles + 1;
            setCycles(nc);
            recordGameResult({ gameId: 'breathing-rhythm', mode, score: nc, unit: 'cycles' });
          }
          soundFX.tick();
          return steps[nextIdx].sec;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [running, stepIdx, steps, cycles, mode, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto select-none py-2">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(Object.keys(BREATH_MODES) as (keyof typeof BREATH_MODES)[]).map((m) => (
          <button key={m} onClick={() => selectMode(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="h-56 flex items-center justify-center">
        <div
          style={{ transform: `scale(${running ? cur.scale : 1})` }}
          className="w-36 h-36 rounded-full bg-gradient-to-br from-teal-400/35 to-lime-400/35 border-2 border-lime-400/70 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out shadow-xl shadow-lime-400/10"
        >
          <span className="text-sm font-extrabold text-lime-300 uppercase tracking-wider">{running ? cur.label : 'Ready'}</span>
          <span className="text-3xl font-black text-white mt-1">{running ? count : '•'}</span>
        </div>
      </div>

      <div className="text-xs font-bold text-slate-400">Completed Cycles: <strong className="text-lime-400">{cycles}</strong></div>

      <button onClick={() => { setRunning((r) => !r); soundFX.click(); }} className="px-7 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
        {running ? 'Pause Session' : 'Begin Calm Breathing'}
      </button>
    </div>
  );
};

// ============================================================================
// 8. KALEIDOSCOPE FLOW (6 / 8 / 12-Fold Radial Neon Mirror Canvas)
// ============================================================================
export const KaleidoscopeFlow: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [folds, setFolds] = useState<6 | 8 | 12>(8);
  const hueRef = useRef(90);
  const dragging = useRef(false);
  const prevPt = useRef<{ x: number; y: number } | null>(null);

  const clear = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, c.width, c.height);
    soundFX.click();
  }, []);

  useEffect(() => { clear(); }, [clear]);

  const toPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * c.width, y: ((clientY - r.top) / r.height) * c.height };
  };

  const drawMirror = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c || !dragging.current) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pt = toPt(clientX, clientY);
    const last = prevPt.current || pt;
    const cx = c.width / 2, cy = c.height / 2;
    hueRef.current = (hueRef.current + 2) % 360;
    ctx.strokeStyle = `hsl(${hueRef.current}, 90%, 62%)`;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    for (let i = 0; i < folds; i++) {
      const a = (Math.PI * 2 * i) / folds;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(last.x - cx, last.y - cy);
      ctx.lineTo(pt.x - cx, pt.y - cy);
      ctx.stroke();
      ctx.scale(1, -1);
      ctx.beginPath();
      ctx.moveTo(last.x - cx, last.y - cy);
      ctx.lineTo(pt.x - cx, pt.y - cy);
      ctx.stroke();
      ctx.restore();
    }
    prevPt.current = pt;
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {([6, 8, 12] as const).map((f) => (
            <button key={f} onClick={() => setFolds(f)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${folds === f ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{f}-Fold</button>
          ))}
        </div>
        <button onClick={clear} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Clear</button>
      </div>

      <canvas
        ref={canvasRef}
        width={380}
        height={380}
        onMouseDown={(e) => { dragging.current = true; prevPt.current = toPt(e.clientX, e.clientY); }}
        onMouseMove={(e) => drawMirror(e.clientX, e.clientY)}
        onMouseUp={() => { dragging.current = false; prevPt.current = null; }}
        onMouseLeave={() => { dragging.current = false; prevPt.current = null; }}
        onTouchStart={(e) => { if (e.touches[0]) { dragging.current = true; prevPt.current = toPt(e.touches[0].clientX, e.touches[0].clientY); } }}
        onTouchMove={(e) => { if (e.touches[0]) drawMirror(e.touches[0].clientX, e.touches[0].clientY); }}
        onTouchEnd={() => { dragging.current = false; prevPt.current = null; }}
        className="w-full max-w-[380px] aspect-square rounded-2xl border border-slate-800 cursor-crosshair touch-none"
      />
      <div className="text-xs text-slate-400">Drag slowly across the canvas to paint luminous mirrored kaleidoscope ribbons.</div>
    </div>
  );
};
