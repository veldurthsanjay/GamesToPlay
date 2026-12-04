import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. TOWER DEFENSE (Grid Path Defense with Laser, Frost & Cannon Towers)
// ============================================================================
const TD_PATH: [number, number][] = [
  [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6],
  [2, 6], [3, 6], [3, 5], [3, 4], [3, 3], [3, 2], [3, 1],
  [4, 1], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7],
];
const TD_PATH_SET = new Set(TD_PATH.map(([r, c]) => `${r}-${c}`));

type TowerKind = 'laser' | 'frost' | 'cannon';
const TOWER_STATS: Record<TowerKind, { cost: number; dmg: number; range: number; color: string; label: string }> = {
  laser: { cost: 40, dmg: 14, range: 2.3, color: '#A3E635', label: 'Laser ($40)' },
  frost: { cost: 55, dmg: 8, range: 2.4, color: '#38BDF8', label: 'Frost ($55)' },
  cannon: { cost: 75, dmg: 30, range: 2.7, color: '#FB923C', label: 'Cannon ($75)' },
};

export const TowerDefense: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Standard 10 Waves' | 'Commander Hard'>('Standard 10 Waves');
  const [gold, setGold] = useState(120);
  const [lives, setLives] = useState(10);
  const [wave, setWave] = useState(0);
  const [selectedTool, setSelectedTool] = useState<TowerKind>('laser');
  const [towers, setTowers] = useState<{ r: number; c: number; kind: TowerKind; cd: number }[]>([]);
  const [enemies, setEnemies] = useState<{ id: number; idx: number; prog: number; hp: number; maxHp: number; slow: number }[]>([]);
  const [waveActive, setWaveActive] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const towersRef = useRef(towers);
  towersRef.current = towers;

  const reset = (m: 'Standard 10 Waves' | 'Commander Hard' = mode) => {
    setMode(m);
    setGold(m === 'Commander Hard' ? 100 : 120);
    setLives(m === 'Commander Hard' ? 6 : 10);
    setWave(0);
    setTowers([]);
    setEnemies([]);
    setWaveActive(false);
    setStatus('playing');
    soundFX.click();
  };

  const placeTower = (r: number, c: number) => {
    if (status !== 'playing' || TD_PATH_SET.has(`${r}-${c}`)) return;
    if (towers.some((t) => t.r === r && t.c === c)) return;
    const cost = TOWER_STATS[selectedTool].cost;
    if (gold < cost) { soundFX.error(); return; }
    setGold((g) => g - cost);
    setTowers((prev) => [...prev, { r, c, kind: selectedTool, cd: 0 }]);
    soundFX.pop();
  };

  const sendWave = () => {
    if (waveActive || status !== 'playing') return;
    const nextW = wave + 1;
    setWave(nextW);
    const count = 4 + nextW * 2;
    const hpBase = (mode === 'Commander Hard' ? 45 : 34) + nextW * 22;
    const spawned = Array.from({ length: count }, (_, i) => ({
      id: nextW * 100 + i,
      idx: 0,
      prog: -i * 0.75,
      hp: hpBase,
      maxHp: hpBase,
      slow: 0,
    }));
    setEnemies(spawned);
    setWaveActive(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!waveActive || status !== 'playing') return;
    const iv = setInterval(() => {
      setEnemies((prev) => {
        let goldEarned = 0;
        let leaked = 0;
        const next: typeof prev = [];

        // Move enemies
        for (const e of prev) {
          const spd = e.slow > 0 ? 0.065 : 0.11;
          const nextProg = e.prog + spd;
          const idx = Math.floor(Math.max(0, nextProg));
          if (idx >= TD_PATH.length - 1) {
            leaked++;
            continue;
          }
          next.push({ ...e, idx, prog: nextProg, slow: Math.max(0, e.slow - 1) });
        }

        // Towers fire
        for (const tw of towersRef.current) {
          if (tw.cd > 0) { tw.cd--; continue; }
          const stats = TOWER_STATS[tw.kind];
          const target = next.find((e) => {
            if (e.prog < 0) return false;
            const [er, ec] = TD_PATH[e.idx];
            return Math.hypot(er - tw.r, ec - tw.c) <= stats.range;
          });
          if (target) {
            target.hp -= stats.dmg;
            if (tw.kind === 'frost') target.slow = 18;
            tw.cd = tw.kind === 'cannon' ? 8 : 4;
          }
        }

        const survivors = next.filter((e) => {
          if (e.hp <= 0) { goldEarned += 14; return false; }
          return true;
        });

        if (goldEarned > 0) setGold((g) => g + goldEarned);
        if (leaked > 0) {
          soundFX.error();
          setLives((l) => {
            const nl = l - leaked;
            if (nl <= 0) {
              setStatus('lost');
              setWaveActive(false);
              recordGameResult({ gameId: 'tower-defense', mode, score: Math.max(0, wave - 1), unit: 'waves' });
              return 0;
            }
            return nl;
          });
        }
        if (survivors.length === 0) {
          setWaveActive(false);
          soundFX.success();
          if (wave >= 10) {
            setStatus('won');
            soundFX.victory();
            recordGameResult({ gameId: 'tower-defense', mode, score: 10, unit: 'waves' });
          }
        }
        return survivors;
      });
    }, 100);
    return () => clearInterval(iv);
  }, [waveActive, status, wave, mode, recordGameResult]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['Standard 10 Waves', 'Commander Hard'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold text-slate-300">
          <span>Wave: <strong className="text-white">{wave}/10</strong></span>
          <span>Gold: <strong className="text-amber-400">${gold}</strong></span>
          <span>Lives: <strong className="text-rose-400">{lives}</strong></span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {(Object.keys(TOWER_STATS) as TowerKind[]).map((k) => (
          <button
            key={k}
            onClick={() => setSelectedTool(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${selectedTool === k ? 'bg-white text-slate-950 border-white' : 'bg-slate-800 text-slate-300 border-slate-700'}`}
          >
            {TOWER_STATS[k].label}
          </button>
        ))}
        <button
          onClick={sendWave}
          disabled={waveActive || status !== 'playing'}
          className="px-4 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-extrabold text-xs disabled:opacity-40 flex items-center gap-1"
        >
          <Play className="w-3.5 h-3.5" /> {waveActive ? 'Wave Running...' : `Start Wave ${wave + 1}`}
        </button>
      </div>

      <div className="grid grid-cols-8 gap-1 p-2 rounded-xl bg-slate-950 border border-slate-800 w-full max-w-[440px]">
        {Array.from({ length: 7 * 8 }).map((_, i) => {
          const r = Math.floor(i / 8), c = i % 8;
          const isPath = TD_PATH_SET.has(`${r}-${c}`);
          const tw = towers.find((t) => t.r === r && t.c === c);
          const here = enemies.filter((e) => e.prog >= 0 && TD_PATH[e.idx][0] === r && TD_PATH[e.idx][1] === c);
          return (
            <button
              key={i}
              type="button"
              onClick={() => placeTower(r, c)}
              className={`aspect-square rounded-md flex items-center justify-center relative text-xs font-black transition-colors ${
                isPath ? 'bg-amber-950/60 border border-amber-800/40' : tw ? 'bg-slate-800 border border-slate-600' : 'bg-slate-900 hover:bg-slate-800 border border-slate-800/80'
              }`}
            >
              {tw && <span style={{ color: TOWER_STATS[tw.kind].color }}>{tw.kind === 'laser' ? '▲' : tw.kind === 'frost' ? '❄' : '●'}</span>}
              {here.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center shadow">
                  {here.length > 1 ? here.length : '👾'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {status !== 'playing' && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          {status === 'won' ? 'Victory! All 10 Waves Defended Play Again' : `Base Overrun on Wave ${wave} Retry`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 2. BATTLESHIP (10x10 Naval Radar Fleet Hunt vs Smart AI)
// ============================================================================
const SHIP_SIZES = [5, 4, 3, 3, 2];

function placeFleet(): number[][] {
  const b = Array.from({ length: 10 }, () => Array(10).fill(0));
  for (let sIdx = 0; sIdx < SHIP_SIZES.length; sIdx++) {
    const len = SHIP_SIZES[sIdx];
    let placed = false;
    while (!placed) {
      const horiz = Math.random() > 0.5;
      const r = Math.floor(Math.random() * (horiz ? 10 : 10 - len));
      const c = Math.floor(Math.random() * (horiz ? 10 - len : 10));
      let ok = true;
      for (let k = 0; k < len; k++) {
        if (b[r + (horiz ? 0 : k)][c + (horiz ? k : 0)] !== 0) { ok = false; break; }
      }
      if (ok) {
        for (let k = 0; k < len; k++) b[r + (horiz ? 0 : k)][c + (horiz ? k : 0)] = sIdx + 1;
        placed = true;
      }
    }
  }
  return b;
}

export const Battleship: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [enemyFleet, setEnemyFleet] = useState<number[][]>(() => placeFleet());
  const [shots, setShots] = useState<number[][]>(() => Array.from({ length: 10 }, () => Array(10).fill(0))); // 0 none, 1 miss, 2 hit
  const [shotCount, setShotCount] = useState(0);
  const [hits, setHits] = useState(0);
  const [won, setWon] = useState(false);

  const totalShipCells = SHIP_SIZES.reduce((a, b) => a + b, 0);

  const reset = () => {
    setEnemyFleet(placeFleet());
    setShots(Array.from({ length: 10 }, () => Array(10).fill(0)));
    setShotCount(0);
    setHits(0);
    setWon(false);
    soundFX.click();
  };

  const fire = (r: number, c: number) => {
    if (won || shots[r][c] !== 0) return;
    const next = shots.map((row) => [...row]);
    const isHit = enemyFleet[r][c] > 0;
    next[r][c] = isHit ? 2 : 1;
    const nextShots = shotCount + 1;
    const nextHits = hits + (isHit ? 1 : 0);
    setShots(next);
    setShotCount(nextShots);
    setHits(nextHits);
    if (isHit) soundFX.success();
    else soundFX.tick();

    if (nextHits >= totalShipCells) {
      setWon(true);
      soundFX.victory();
      recordGameResult({ gameId: 'battleship', mode: 'Standard Fleet (10×10)', score: nextShots, unit: 'shots' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Hits: <strong className="text-lime-400">{hits}/{totalShipCells}</strong></span>
        <span>Shots Fired: <strong className="text-white">{shotCount}</strong></span>
        <button onClick={reset} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> New Fleet</button>
      </div>

      <div className="grid grid-cols-10 gap-1 p-2 rounded-xl bg-slate-950 border border-slate-800 w-full max-w-[360px] aspect-square">
        {shots.map((row, r) =>
          row.map((val, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => fire(r, c)}
              className={`rounded-sm flex items-center justify-center text-xs font-black transition-colors ${
                val === 2
                  ? 'bg-rose-500 text-white'
                  : val === 1
                    ? 'bg-slate-800 text-slate-500'
                    : 'bg-sky-950/70 hover:bg-sky-800/70 border border-sky-800/40'
              }`}
            >
              {val === 2 ? '✕' : val === 1 ? '•' : ''}
            </button>
          ))
        )}
      </div>

      <div className="text-xs text-slate-400 text-center">Sink all 5 hidden enemy vessels (lengths 5, 4, 3, 3, 2) in as few salvos as possible.</div>
      {won && (
        <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Enemy Fleet Sunk in {shotCount} Shots! Play Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 3. CITY BUILDER MINI (5x5 Adjacency Bonus Urban Planner)
// ============================================================================
type TileType = 'empty' | 'house' | 'park' | 'shop' | 'power';
const BUILD_INFO: Record<Exclude<TileType, 'empty'>, { cost: number; label: string; icon: string; color: string }> = {
  house: { cost: 20, label: 'Home ($20)', icon: '🏠', color: 'bg-sky-500/25 border-sky-400' },
  park: { cost: 15, label: 'Park ($15)', icon: '🌳', color: 'bg-emerald-500/25 border-emerald-400' },
  shop: { cost: 30, label: 'Shop ($30)', icon: '🏪', color: 'bg-amber-500/25 border-amber-400' },
  power: { cost: 40, label: 'Solar ($40)', icon: '⚡', color: 'bg-lime-400/25 border-lime-400' },
};

export const CityBuilderMini: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'20-Turn Mayor' | 'Sandbox'>('20-Turn Mayor');
  const [grid, setGrid] = useState<TileType[][]>(() => Array.from({ length: 5 }, () => Array(5).fill('empty')));
  const [tool, setTool] = useState<Exclude<TileType, 'empty'>>('house');
  const [funds, setFunds] = useState(120);
  const [turn, setTurn] = useState(1);
  const [finished, setFinished] = useState(false);

  const calcStats = (g: TileType[][]) => {
    let pop = 0;
    let income = 10;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const t = g[r][c];
        const adj: TileType[] = [];
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          if (r + dr >= 0 && r + dr < 5 && c + dc >= 0 && c + dc < 5) adj.push(g[r + dr][c + dc]);
        }
        if (t === 'house') {
          const parkBonus = adj.filter((x) => x === 'park').length * 15;
          const powerBonus = adj.some((x) => x === 'power') ? 20 : 0;
          pop += 20 + parkBonus + powerBonus;
          income += 6;
        } else if (t === 'shop') {
          income += 12 + adj.filter((x) => x === 'house').length * 8;
        } else if (t === 'power') {
          income += 5;
        }
      }
    }
    return { pop, income };
  };

  const stats = calcStats(grid);

  const reset = (m: '20-Turn Mayor' | 'Sandbox' = mode) => {
    setMode(m);
    setGrid(Array.from({ length: 5 }, () => Array(5).fill('empty')));
    setFunds(120);
    setTurn(1);
    setFinished(false);
    soundFX.click();
  };

  const buildAt = (r: number, c: number) => {
    if (finished || grid[r][c] !== 'empty') return;
    const cost = BUILD_INFO[tool].cost;
    if (funds < cost) { soundFX.error(); return; }
    const next = grid.map((row) => [...row]);
    next[r][c] = tool;
    const nextStats = calcStats(next);
    const nextFunds = funds - cost + nextStats.income;
    const nextTurn = turn + 1;
    setGrid(next);
    setFunds(nextFunds);
    setTurn(nextTurn);
    soundFX.pop();
    if (mode === '20-Turn Mayor' && nextTurn > 20) {
      setFinished(true);
      soundFX.victory();
      recordGameResult({ gameId: 'city-builder-mini', mode, score: nextStats.pop, unit: 'pop' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['20-Turn Mayor', 'Sandbox'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="flex items-center gap-4 text-xs sm:text-sm font-bold text-slate-300">
        <span>Pop: <strong className="text-lime-400">{stats.pop}</strong></span>
        <span>Funds: <strong className="text-amber-400">${funds}</strong> (+${stats.income}/turn)</span>
        {mode === '20-Turn Mayor' && <span>Turn: <strong className="text-white">{Math.min(20, turn)}/20</strong></span>}
      </div>

      <div className="grid grid-cols-4 gap-1.5 w-full">
        {(Object.keys(BUILD_INFO) as Exclude<TileType, 'empty'>[]).map((k) => (
          <button
            key={k}
            onClick={() => setTool(k)}
            className={`py-2 px-1 rounded-lg text-[11px] font-bold border ${tool === k ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}
          >
            {BUILD_INFO[k].icon} {BUILD_INFO[k].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-2 p-2.5 rounded-2xl bg-slate-900 border border-slate-800 w-full max-w-[330px] aspect-square">
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => buildAt(r, c)}
              className={`rounded-xl border flex items-center justify-center text-2xl transition-colors ${
                cell === 'empty' ? 'bg-slate-950 border-slate-800 hover:border-lime-400/60' : BUILD_INFO[cell].color
              }`}
            >
              {cell !== 'empty' ? BUILD_INFO[cell].icon : ''}
            </button>
          ))
        )}
      </div>

      <div className="text-xs text-slate-400 text-center">Place Homes next to Parks & Solar for population bonuses; Shops next to Homes boost tax income.</div>
      {finished && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Term Complete Final Population: {stats.pop}! New City
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. LEMONADE TYCOON (14-Day Weather & Pricing Business Sim)
// ============================================================================
const WEATHERS = [
  { name: 'Scorching Sun', icon: '☀️', demand: 1.55 },
  { name: 'Warm & Breezy', icon: '⛅', demand: 1.15 },
  { name: 'Cloudy Afternoon', icon: '☁️', demand: 0.8 },
  { name: 'Light Rain', icon: '🌧️', demand: 0.5 },
];

export const LemonadeTycoon: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [day, setDay] = useState(1);
  const [cash, setCash] = useState(40);
  const [cupsToMake, setCupsToMake] = useState(30);
  const [priceCents, setPriceCents] = useState(125);
  const [weatherIdx, setWeatherIdx] = useState(0);
  const [log, setLog] = useState('Set your daily batch & price, then open the stand!');
  const [done, setDone] = useState(false);

  const weather = WEATHERS[weatherIdx];
  const cupCost = 0.45;
  const maxAffordable = Math.floor(cash / cupCost);

  const reset = () => {
    setDay(1); setCash(40); setCupsToMake(30); setPriceCents(125);
    setWeatherIdx(0); setDone(false);
    setLog('Fresh 14-day summer run! Watch the forecast before brewing.');
    soundFX.click();
  };

  const runDay = () => {
    if (done) return;
    const batch = Math.min(cupsToMake, maxAffordable);
    const expense = batch * cupCost;
    const price = priceCents / 100;
    const priceAppeal = Math.max(0.15, 2.25 - price * 0.85);
    const customers = Math.round((28 + Math.random() * 14) * weather.demand * priceAppeal);
    const sold = Math.min(batch, customers);
    const revenue = sold * price;
    const nextCash = Number((cash - expense + revenue).toFixed(2));
    setCash(nextCash);
    setLog(`Day ${day}: Sold ${sold}/${batch} cups at $${price.toFixed(2)} Profit $${(revenue - expense).toFixed(2)}`);
    soundFX.success();

    if (day >= 14) {
      setDone(true);
      soundFX.victory();
      recordGameResult({ gameId: 'lemonade-tycoon', mode: '14-Day Summer Run', score: Math.round(nextCash), unit: '$' });
    } else {
      setDay(day + 1);
      setWeatherIdx(Math.floor(Math.random() * WEATHERS.length));
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="grid grid-cols-3 gap-2 w-full text-center">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800"><div className="text-[11px] text-slate-400">DAY</div><div className="text-xl font-black text-white">{day} / 14</div></div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800"><div className="text-[11px] text-slate-400">CASH</div><div className="text-xl font-black text-lime-400">${cash.toFixed(2)}</div></div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800"><div className="text-[11px] text-slate-400">FORECAST</div><div className="text-sm font-bold text-amber-300 mt-1">{weather.icon} {weather.name}</div></div>
      </div>

      <div className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <label className="block text-xs font-bold text-slate-300">
          Cups to Brew: <strong className="text-lime-400">{Math.min(cupsToMake, maxAffordable)} cups</strong> (Cost: ${(Math.min(cupsToMake, maxAffordable) * cupCost).toFixed(2)})
          <input type="range" min={5} max={Math.max(5, Math.min(120, maxAffordable))} value={Math.min(cupsToMake, maxAffordable)} onChange={(e) => setCupsToMake(Number(e.target.value))} className="w-full accent-lime-400 mt-1" />
        </label>
        <label className="block text-xs font-bold text-slate-300">
          Price per Cup: <strong className="text-sky-400">${(priceCents / 100).toFixed(2)}</strong>
          <input type="range" min={50} max={250} step={5} value={priceCents} onChange={(e) => setPriceCents(Number(e.target.value))} className="w-full accent-sky-400 mt-1" />
        </label>
        <div className="text-xs font-semibold text-amber-300 text-center">{log}</div>
      </div>

      {!done ? (
        <button onClick={runDay} className="w-full py-3.5 rounded-xl bg-lime-400 text-slate-950 font-black text-sm">
          Open Lemonade Stand (Day {day})
        </button>
      ) : (
        <button onClick={reset} className="w-full py-3.5 rounded-xl bg-lime-400 text-slate-950 font-black text-sm">
          Summer Complete Final Cash: ${cash.toFixed(2)}! Play Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 5. IDLE FACTORY (Incremental Automated Production Tycoon)
// ============================================================================
interface Generator { id: string; name: string; baseCost: number; cps: number; count: number; }
const INIT_GENS: Generator[] = [
  { id: 'bot', name: 'Assembly Bot', baseCost: 15, cps: 1, count: 0 },
  { id: 'belt', name: 'Smart Conveyor', baseCost: 85, cps: 6, count: 0 },
  { id: 'arm', name: 'Laser Welder', baseCost: 360, cps: 24, count: 0 },
  { id: 'core', name: 'Quantum Forge', baseCost: 1400, cps: 95, count: 0 },
];

export const IdleFactory: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [credits, setCredits] = useState(0);
  const [gens, setGens] = useState<Generator[]>(INIT_GENS);
  const [clickPower, setClickPower] = useState(1);

  const cps = gens.reduce((sum, g) => sum + g.count * g.cps, 0);

  useEffect(() => {
    const iv = setInterval(() => {
      if (cps > 0) setCredits((c) => c + cps / 5);
    }, 200);
    return () => clearInterval(iv);
  }, [cps]);

  const produce = () => {
    setCredits((c) => c + clickPower);
    soundFX.tick();
  };

  const buyGen = (idx: number) => {
    const g = gens[idx];
    const cost = Math.round(g.baseCost * Math.pow(1.18, g.count));
    if (credits < cost) { soundFX.error(); return; }
    setCredits((c) => c - cost);
    const next = gens.map((item, i) => (i === idx ? { ...item, count: item.count + 1 } : item));
    setGens(next);
    const newCps = next.reduce((s, item) => s + item.count * item.cps, 0);
    soundFX.success();
    recordGameResult({ gameId: 'idle-factory', mode: 'Auto-Save Factory', score: newCps, unit: 'cr/s' });
  };

  const upgradeClick = () => {
    const cost = clickPower * 45;
    if (credits < cost) { soundFX.error(); return; }
    setCredits((c) => c - cost);
    setClickPower((p) => p * 2);
    soundFX.victory();
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
        <div>
          <div className="text-xs font-bold uppercase text-slate-400">Factory Credits</div>
          <div className="text-3xl font-black text-lime-400">{Math.floor(credits).toLocaleString()}</div>
        </div>
        <div className="text-right">
          <div className="text-xs font-bold uppercase text-slate-400">Auto Output</div>
          <div className="text-xl font-black text-sky-400">+{cps}/sec</div>
        </div>
      </div>

      <div className="flex gap-2 w-full">
        <button onClick={produce} className="flex-1 py-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.98] text-slate-950 font-black text-base">
          ⚡ Craft Core (+{clickPower})
        </button>
        <button onClick={upgradeClick} disabled={credits < clickPower * 45} className="px-4 py-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs disabled:opacity-40">
          2× Click (${clickPower * 45})
        </button>
      </div>

      <div className="w-full space-y-2">
        {gens.map((g, idx) => {
          const cost = Math.round(g.baseCost * Math.pow(1.18, g.count));
          const affordable = credits >= cost;
          return (
            <button
              key={g.id}
              onClick={() => buyGen(idx)}
              disabled={!affordable}
              className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all ${
                affordable ? 'bg-slate-800 border-lime-400/50 hover:border-lime-400' : 'bg-slate-900/70 border-slate-800 opacity-60'
              }`}
            >
              <div>
                <div className="font-bold text-white text-sm">{g.name} <span className="text-lime-400">×{g.count}</span></div>
                <div className="text-xs text-slate-400">+{g.cps} credits/sec each</div>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-slate-950 text-amber-400 font-extrabold text-xs">${cost.toLocaleString()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
