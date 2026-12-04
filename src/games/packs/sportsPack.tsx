import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. CRICKET BATTING (Timing-Meter Canvas Cricket 2 Overs / 5 Overs)
// ============================================================================
export const CricketBatting: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [overs, setOvers] = useState<2 | 5>(2);
  const totalBalls = overs * 6;
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [ballPos, setBallPos] = useState(0); // 0 to 100, sweet spot ~78-88
  const [bowling, setBowling] = useState(false);
  const [commentary, setCommentary] = useState('Click Bowl or tap Swing as the ball hits the lime sweet zone!');
  const [ballLog, setBallLog] = useState<string[]>([]);
  const [over, setOver] = useState(false);

  const posRef = useRef(0);
  const speedRef = useRef(1.9);
  const swungRef = useRef(false);

  const reset = (ov: 2 | 5 = overs) => {
    setOvers(ov);
    setRuns(0);
    setWickets(0);
    setBalls(0);
    setBallPos(0);
    setBowling(false);
    setBallLog([]);
    setOver(false);
    setCommentary('Ready at the crease! Press Bowl Delivery to face the first ball.');
    soundFX.click();
  };

  const endInnings = useCallback((finalRuns: number, ov: 2 | 5) => {
    setOver(true);
    setBowling(false);
    soundFX.victory();
    recordGameResult({
      gameId: 'cricket-batting',
      mode: ov === 2 ? '2 Overs (12 Balls)' : '5 Overs (30 Balls)',
      score: finalRuns,
      unit: 'runs',
    });
  }, [recordGameResult]);

  const bowl = useCallback(() => {
    if (bowling || over) return;
    posRef.current = 0;
    swungRef.current = false;
    speedRef.current = 1.65 + Math.random() * 1.35;
    setBallPos(0);
    setBowling(true);
    setCommentary(speedRef.current > 2.4 ? 'Fast yorker incoming!' : 'Flighted delivery watch the bounce!');
    soundFX.tick();
  }, [bowling, over]);

  const registerOutcome = useCallback((label: string, addRuns: number, isOut: boolean) => {
    setBowling(false);
    const nextRuns = runs + addRuns;
    const nextWkts = wickets + (isOut ? 1 : 0);
    const nextBalls = balls + 1;
    setRuns(nextRuns);
    setWickets(nextWkts);
    setBalls(nextBalls);
    setBallLog((prev) => [...prev.slice(-11), label]);
    if (nextBalls >= totalBalls || nextWkts >= 3) {
      endInnings(nextRuns, overs);
    }
  }, [runs, wickets, balls, totalBalls, overs, endInnings]);

  const swing = useCallback((shot: 'loft' | 'drive') => {
    if (!bowling || swungRef.current) return;
    swungRef.current = true;
    const p = posRef.current;
    const dist = Math.abs(p - 82);
    if (dist <= 5.5) {
      const r = shot === 'loft' ? 6 : 4;
      setCommentary(r === 6 ? 'MASSIVE SIX! Sails into the upper deck!' : 'CRACKING FOUR! Pierces the cover gap!');
      soundFX.victory();
      registerOutcome(String(r), r, false);
    } else if (dist <= 12) {
      const r = shot === 'loft' ? 4 : 2;
      setCommentary(r === 4 ? 'FOUR RUNS! Timed cleanly to the boundary!' : 'Quick TWO runs between the wickets!');
      soundFX.success();
      registerOutcome(String(r), r, false);
    } else if (dist <= 20) {
      setCommentary('Single taken smart rotation of strike.');
      soundFX.pop();
      registerOutcome('1', 1, false);
    } else {
      const isOut = shot === 'loft' || dist > 30;
      setCommentary(isOut ? 'OUT! Mistimed edge wicket falls!' : 'Dot ball beaten outside off.');
      soundFX.error();
      registerOutcome(isOut ? 'W' : '•', 0, isOut);
    }
  }, [bowling, registerOutcome]);

  useEffect(() => {
    if (!bowling) return;
    let raf = 0;
    const tick = () => {
      posRef.current += speedRef.current;
      setBallPos(posRef.current);
      if (posRef.current >= 100 && !swungRef.current) {
        swungRef.current = true;
        setCommentary('Clean bowled / dot ball too late on the swing!');
        soundFX.error();
        registerOutcome('W', 0, true);
        return;
      }
      if (!swungRef.current) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bowling, registerOutcome]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); bowling ? swing('loft') : bowl(); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { if (bowling) swing('drive'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bowling, swing, bowl]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {([2, 5] as const).map((o) => (
            <button key={o} onClick={() => reset(o)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${overs === o ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
              {o} Overs
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold">
          <span className="text-lime-400 text-base">{runs}/{wickets}</span>
          <span className="text-slate-400">({Math.floor(balls / 6)}.{balls % 6} / {overs}.0 ov)</span>
          <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Pitch Visualization */}
      <div className="w-full p-5 rounded-2xl bg-emerald-950/70 border border-emerald-800/60 space-y-4">
        <div className="relative h-28 rounded-xl bg-amber-900/35 border border-amber-700/40 overflow-hidden flex items-center">
          {/* Bowler end & Crease */}
          <div className="absolute left-3 text-[10px] font-bold text-slate-400">BOWLER</div>
          {/* Sweet Spot Zone */}
          <div className="absolute top-0 bottom-0 bg-lime-400/25 border-x-2 border-lime-400" style={{ left: '76%', width: '13%' }}>
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-black text-lime-300">SWEET</span>
          </div>
          {/* Stumps */}
          <div className="absolute right-3 top-6 bottom-6 w-1.5 bg-amber-300 rounded-full" />
          {/* Ball */}
          {bowling && (
            <div
              className="absolute w-6 h-6 rounded-full bg-rose-500 border-2 border-white shadow-lg"
              style={{ left: `calc(${Math.min(96, ballPos)}% - 12px)`, top: '44px' }}
            />
          )}
        </div>
        <div className="text-center text-sm font-bold text-lime-300 min-h-[20px]">{commentary}</div>
        <div className="flex flex-wrap gap-1.5 justify-center min-h-[26px]">
          {ballLog.map((b, i) => (
            <span key={i} className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center ${b === '6' ? 'bg-lime-400 text-slate-950' : b === '4' ? 'bg-sky-400 text-slate-950' : b === 'W' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-200'}`}>
              {b}
            </span>
          ))}
        </div>
      </div>

      {!over ? (
        bowling ? (
          <div className="flex gap-3 w-full">
            <button onClick={() => swing('loft')} className="flex-1 py-3.5 rounded-xl bg-lime-400 text-slate-950 font-black text-sm">LOFT FOR SIX (Space)</button>
            <button onClick={() => swing('drive')} className="flex-1 py-3.5 rounded-xl bg-sky-400 text-slate-950 font-black text-sm">SAFE DRIVE (→)</button>
          </div>
        ) : (
          <button onClick={bowl} className="w-full py-3.5 rounded-xl bg-lime-400 text-slate-950 font-black text-sm">
            Bowl Next Delivery (Space)
          </button>
        )
      ) : (
        <div className="w-full p-4 rounded-xl bg-slate-900 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-white">Innings Complete: {runs}/{wickets} in {balls} balls!</div>
          <button onClick={() => reset()} className="mt-2 px-6 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">Play New Innings</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. SUPER OVER CRICKET (6-Ball High-Pressure Target Chase)
// ============================================================================
export const SuperOverCricket: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [target, setTarget] = useState<14 | 18 | 22>(14);
  const [runs, setRuns] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(6);
  const [wicketsLeft, setWicketsLeft] = useState(2);
  const [cursor, setCursor] = useState(0);
  const [active, setActive] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const curRef = useRef(0);
  const dirRef = useRef(1);

  const reset = (t: 14 | 18 | 22 = target) => {
    setTarget(t);
    setRuns(0);
    setBallsLeft(6);
    setWicketsLeft(2);
    setLog([]);
    setStatus('playing');
    setActive(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!active || status !== 'playing') return;
    const spd = target === 22 ? 3.5 : target === 18 ? 2.8 : 2.2;
    let raf = 0;
    const step = () => {
      curRef.current += spd * dirRef.current;
      if (curRef.current >= 100) { curRef.current = 100; dirRef.current = -1; }
      if (curRef.current <= 0) { curRef.current = 0; dirRef.current = 1; }
      setCursor(curRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, status, target]);

  const strike = () => {
    if (status !== 'playing') return;
    const dist = Math.abs(curRef.current - 50);
    let add = 0;
    let wkt = 0;
    let tag = '•';
    if (dist <= 6) { add = 6; tag = '6'; soundFX.victory(); }
    else if (dist <= 13) { add = 4; tag = '4'; soundFX.success(); }
    else if (dist <= 22) { add = 2; tag = '2'; soundFX.pop(); }
    else if (dist <= 30) { add = 1; tag = '1'; soundFX.tick(); }
    else { wkt = 1; tag = 'W'; soundFX.error(); }

    const nextRuns = runs + add;
    const nextBalls = ballsLeft - 1;
    const nextWkts = wicketsLeft - wkt;
    setRuns(nextRuns);
    setBallsLeft(nextBalls);
    setWicketsLeft(nextWkts);
    setLog((prev) => [...prev, tag]);

    const modeLabel = target === 14 ? 'Target 14' : target === 18 ? 'Target 18' : 'Target 22 (Clutch)';
    if (nextRuns >= target) {
      setStatus('won');
      setActive(false);
      soundFX.victory();
      recordGameResult({ gameId: 'super-over-cricket', mode: modeLabel, score: nextRuns, unit: 'runs' });
    } else if (nextBalls <= 0 || nextWkts <= 0) {
      setStatus('lost');
      setActive(false);
      soundFX.error();
      recordGameResult({ gameId: 'super-over-cricket', mode: modeLabel, score: nextRuns, unit: 'runs' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex gap-1.5">
        {([14, 18, 22] as const).map((t) => (
          <button key={t} onClick={() => reset(t)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${target === t ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
            Chase {t}
          </button>
        ))}
      </div>

      <div className="w-full p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-center">
        <div className="text-sm font-bold text-slate-300">
          Need <strong className="text-lime-400 text-lg">{Math.max(0, target - runs)}</strong> runs from <strong className="text-white">{ballsLeft}</strong> balls ({wicketsLeft} wkts left)
        </div>

        {/* Timing Meter */}
        <div className="relative h-10 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden">
          <div className="absolute inset-y-0 left-[28%] right-[28%] bg-sky-500/20" />
          <div className="absolute inset-y-0 left-[37%] right-[37%] bg-amber-400/30" />
          <div className="absolute inset-y-0 left-[44%] right-[44%] bg-lime-400/50 border-x border-lime-300" />
          <div className="absolute top-0 bottom-0 w-2 bg-white shadow-lg" style={{ left: `calc(${cursor}% - 4px)` }} />
        </div>

        <div className="flex justify-center gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`w-9 h-9 rounded-full border flex items-center justify-center text-xs font-black ${log[i] === '6' ? 'bg-lime-400 text-slate-950 border-lime-300' : log[i] === '4' ? 'bg-sky-400 text-slate-950 border-sky-300' : log[i] === 'W' ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-950 border-slate-700 text-slate-400'}`}>
              {log[i] ?? i + 1}
            </div>
          ))}
        </div>
      </div>

      {status === 'playing' ? (
        <button onClick={strike} className="w-full py-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.98] text-slate-950 font-black text-base">
          SMASH DELIVERY!
        </button>
      ) : (
        <div className="w-full p-4 rounded-xl bg-slate-900 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-white">
            {status === 'won' ? `SUPER OVER CHASED! Scored ${runs} runs!` : `Fell Short (${runs}/${target})`}
          </div>
          <button onClick={() => reset()} className="mt-2 px-6 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">Play Super Over Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. PENALTY SHOOTOUT (5-Zone Goal Aim vs Diving Goalkeeper)
// ============================================================================
const ZONES = ['Top Left', 'Top Center', 'Top Right', 'Bottom Left', 'Bottom Center', 'Bottom Right'];

export const PenaltyShootout: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'5-Kick Cup' | 'Sudden Death Streak'>('5-Kick Cup');
  const [goals, setGoals] = useState(0);
  const [kicks, setKicks] = useState(0);
  const [keeperZone, setKeeperZone] = useState<number | null>(null);
  const [shotZone, setShotZone] = useState<number | null>(null);
  const [msg, setMsg] = useState('Pick a corner of the net to shoot!');
  const [done, setDone] = useState(false);

  const reset = (m = mode) => {
    setMode(m);
    setGoals(0);
    setKicks(0);
    setKeeperZone(null);
    setShotZone(null);
    setMsg('Pick a corner of the net to shoot!');
    setDone(false);
    soundFX.click();
  };

  const shoot = (zIdx: number) => {
    if (done) return;
    const dive = Math.floor(Math.random() * 6);
    const saved = dive === zIdx || (Math.random() < 0.14 && Math.abs(dive - zIdx) === 3);
    setShotZone(zIdx);
    setKeeperZone(dive);
    const nextKicks = kicks + 1;
    const nextGoals = goals + (saved ? 0 : 1);
    setKicks(nextKicks);
    setGoals(nextGoals);

    if (saved) {
      setMsg(`SAVED! Keeper read ${ZONES[zIdx]}!`);
      soundFX.error();
      if (mode === 'Sudden Death Streak') {
        setDone(true);
        recordGameResult({ gameId: 'penalty-shootout', mode, score: nextGoals, unit: 'goals' });
      }
    } else {
      setMsg(`GOAL! Buried into ${ZONES[zIdx]}!`);
      soundFX.victory();
    }

    if (mode === '5-Kick Cup' && nextKicks >= 5) {
      setDone(true);
      recordGameResult({ gameId: 'penalty-shootout', mode, score: nextGoals, unit: 'goals' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['5-Kick Cup', 'Sudden Death Streak'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="text-sm font-bold text-slate-300">
          Goals: <strong className="text-lime-400">{goals}</strong> {mode === '5-Kick Cup' && `/ ${kicks} of 5`}
        </div>
      </div>

      {/* Goal Frame */}
      <div className="w-full p-4 rounded-2xl bg-emerald-950/70 border-4 border-white/80">
        <div className="grid grid-cols-3 gap-2">
          {ZONES.map((label, idx) => {
            const isShot = shotZone === idx;
            const isKeeper = keeperZone === idx;
            return (
              <button
                key={label}
                type="button"
                disabled={done}
                onClick={() => shoot(idx)}
                className={`h-24 rounded-xl border-2 flex flex-col items-center justify-center text-xs font-bold transition-all ${
                  isShot && isKeeper
                    ? 'bg-rose-500/40 border-rose-400 text-white'
                    : isShot
                      ? 'bg-lime-400/30 border-lime-400 text-lime-200'
                      : isKeeper
                        ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                        : 'bg-slate-900/50 border-white/20 text-slate-200 hover:bg-lime-400/20 hover:border-lime-400'
                }`}
              >
                <span className="text-lg">{isShot ? '⚽' : isKeeper ? '🧤' : '◎'}</span>
                <span className="mt-1">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-sm font-bold text-lime-300">{msg}</div>
      {done && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Play Shootout Again ({goals} Goals)
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. FREE KICK FOOTBALL (Power + Curve Bend Around Defensive Wall)
// ============================================================================
export const FreeKickFootball: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [kicksLeft, setKicksLeft] = useState(10);
  const [score, setScore] = useState(0);
  const [aim, setAim] = useState(0); // -40 to 40
  const [curve, setCurve] = useState(15); // -30 to 30
  const [wind, setWind] = useState(() => Math.floor(Math.random() * 11) - 5);
  const [wallPos, setWallPos] = useState(() => (Math.random() > 0.5 ? -10 : 10));
  const [resultMsg, setResultMsg] = useState('Dial your Aim and Curve to bend around the wall!');

  const reset = () => {
    setKicksLeft(10);
    setScore(0);
    setWind(Math.floor(Math.random() * 11) - 5);
    setWallPos(Math.random() > 0.5 ? -10 : 10);
    setResultMsg('Dial your Aim and Curve to bend around the wall!');
    soundFX.click();
  };

  const strike = () => {
    if (kicksLeft <= 0) return;
    // Check if mid-flight hits wall
    const midX = aim * 0.55 + curve * 0.2;
    const hitWall = Math.abs(midX - wallPos) < 12;
    const finalX = aim + curve * 0.65 + wind * 2.2;
    let pts = 0;
    if (hitWall) {
      setResultMsg('Blocked by the defensive wall! Add opposite curve next time.');
      soundFX.error();
    } else if (Math.abs(finalX) > 42) {
      setResultMsg(`Curled wide of the post (${Math.round(finalX)}).`);
      soundFX.error();
    } else if (Math.abs(finalX) >= 24) {
      pts = 150;
      setResultMsg('TOP BINS! Unstoppable curled free kick! (+150 pts)');
      soundFX.victory();
    } else {
      pts = 80;
      setResultMsg('Goal! Clean finish inside the post (+80 pts).');
      soundFX.success();
    }
    const nextScore = score + pts;
    const nextLeft = kicksLeft - 1;
    setScore(nextScore);
    setKicksLeft(nextLeft);
    setWind(Math.floor(Math.random() * 11) - 5);
    setWallPos(Math.random() > 0.5 ? -12 : 12);
    if (nextLeft === 0) {
      recordGameResult({ gameId: 'free-kick-football', mode: '10-Kick Challenge', score: nextScore, unit: 'pts' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Kicks Left: <strong className="text-white">{kicksLeft}</strong></span>
        <span>Wind: <strong className="text-sky-400">{wind > 0 ? `→ +${wind}` : wind < 0 ? `← ${wind}` : 'Calm'}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {/* Goal & Wall Preview */}
      <div className="relative w-full h-44 rounded-2xl bg-emerald-950/70 border border-emerald-800 overflow-hidden">
        {/* Goal */}
        <div className="absolute top-3 left-[12%] right-[12%] h-16 border-4 border-b-0 border-white/80 rounded-t-md bg-slate-950/40 flex items-center justify-between px-3 text-[10px] font-bold text-lime-300">
          <span>TOP BIN</span>
          <span>TOP BIN</span>
        </div>
        {/* Wall */}
        <div className="absolute top-24 h-8 w-20 rounded-md bg-rose-500/80 border border-rose-300 flex items-center justify-center text-[10px] font-black text-white" style={{ left: `calc(50% + ${wallPos * 2}px - 40px)` }}>
          WALL
        </div>
        {/* Projected landing dot */}
        <div className="absolute top-9 w-3.5 h-3.5 rounded-full bg-lime-400 shadow" style={{ left: `calc(50% + ${Math.max(-46, Math.min(46, aim)) * 3.2}px - 7px)` }} />
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xl">⚽</div>
      </div>

      <div className="w-full space-y-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <label className="block text-xs font-bold text-slate-300">
          Aim Direction ({aim})
          <input type="range" min={-40} max={40} value={aim} onChange={(e) => setAim(Number(e.target.value))} className="w-full accent-lime-400 mt-1" />
        </label>
        <label className="block text-xs font-bold text-slate-300">
          Ball Curve / Spin ({curve > 0 ? `Right +${curve}` : `Left ${curve}`})
          <input type="range" min={-30} max={30} value={curve} onChange={(e) => setCurve(Number(e.target.value))} className="w-full accent-sky-400 mt-1" />
        </label>
      </div>

      <div className="text-sm font-bold text-lime-300 text-center">{resultMsg}</div>

      {kicksLeft > 0 ? (
        <button onClick={strike} className="w-full py-3.5 rounded-xl bg-lime-400 text-slate-950 font-black text-sm">
          STRIKE FREE KICK
        </button>
      ) : (
        <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Final Score: {score} pts Play Again
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 5. BASKETBALL HOOPS (Canvas Arc-Physics Basketball Free Throws)
// ============================================================================
export const BasketballHoops: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'60s Shootout' | 'Endless Streak'>('60s Shootout');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(true);

  const stRef = useRef({
    ball: { x: 90, y: 270, vx: 0, vy: 0, flying: false, scored: false },
    hoopX: 350,
    hoopY: 130,
    hoopDir: 1,
    dragging: false,
    dragX: 90,
    dragY: 270,
    score: 0,
    streak: 0,
    over: false,
  });

  const reset = (m: '60s Shootout' | 'Endless Streak' = mode) => {
    setMode(m);
    stRef.current = {
      ball: { x: 90, y: 270, vx: 0, vy: 0, flying: false, scored: false },
      hoopX: 350, hoopY: 130, hoopDir: 1, dragging: false, dragX: 90, dragY: 270,
      score: 0, streak: 0, over: false,
    };
    setScore(0);
    setStreak(0);
    setTimeLeft(60);
    setRunning(true);
    soundFX.click();
  };

  useEffect(() => {
    if (!running || mode !== '60s Shootout') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stRef.current.over = true;
          setRunning(false);
          soundFX.victory();
          recordGameResult({ gameId: 'basketball-hoops', mode, score: stRef.current.score, unit: 'pts' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, mode, recordGameResult]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const c = canvasRef.current;
      const st = stRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          if (running && !st.over) {
            if (st.score >= 6) {
              st.hoopY += st.hoopDir * 0.7;
              if (st.hoopY < 95 || st.hoopY > 170) st.hoopDir *= -1;
            }
            if (st.ball.flying) {
              st.ball.x += st.ball.vx;
              st.ball.y += st.ball.vy;
              st.ball.vy += 0.34;
              // Backboard bounce
              if (st.ball.x + 14 > st.hoopX + 34 && st.ball.x < st.hoopX + 46 && st.ball.y > st.hoopY - 45 && st.ball.y < st.hoopY + 12) {
                st.ball.vx = -Math.abs(st.ball.vx) * 0.65;
              }
              // Score check through rim
              if (!st.ball.scored && st.ball.vy > 0 && Math.abs(st.ball.x - st.hoopX) < 22 && Math.abs(st.ball.y - st.hoopY) < 12) {
                st.ball.scored = true;
                st.streak += 1;
                const pts = st.streak >= 3 ? 3 : 2;
                st.score += pts;
                setScore(st.score);
                setStreak(st.streak);
                soundFX.success();
              }
              if (st.ball.y > c.height + 30 || st.ball.x > c.width + 30 || st.ball.x < -30) {
                if (!st.ball.scored) {
                  if (mode === 'Endless Streak' && st.score > 0) {
                    st.over = true;
                    setRunning(false);
                    recordGameResult({ gameId: 'basketball-hoops', mode, score: st.score, unit: 'pts' });
                  }
                  st.streak = 0;
                  setStreak(0);
                  soundFX.error();
                }
                st.ball = { x: 85 + Math.random() * 55, y: 270, vx: 0, vy: 0, flying: false, scored: false };
              }
            }
          }

          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, c.width, c.height);

          // Backboard & Rim
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(st.hoopX + 34, st.hoopY - 48, 8, 60);
          ctx.strokeStyle = '#FB923C';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(st.hoopX - 24, st.hoopY);
          ctx.lineTo(st.hoopX + 34, st.hoopY);
          ctx.stroke();

          // Net lines
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(st.hoopX - 20, st.hoopY);
          ctx.lineTo(st.hoopX - 10, st.hoopY + 34);
          ctx.moveTo(st.hoopX + 26, st.hoopY);
          ctx.lineTo(st.hoopX + 16, st.hoopY + 34);
          ctx.stroke();

          // Aim line when dragging
          if (st.dragging && !st.ball.flying) {
            ctx.strokeStyle = '#A3E635';
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(st.ball.x, st.ball.y);
            ctx.lineTo(st.ball.x + (st.ball.x - st.dragX) * 1.1, st.ball.y + (st.ball.y - st.dragY) * 1.1);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Basketball
          ctx.beginPath();
          ctx.arc(st.ball.x, st.ball.y, 14, 0, Math.PI * 2);
          ctx.fillStyle = '#F97316';
          ctx.fill();
          ctx.strokeStyle = '#7C2D12';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, mode, recordGameResult]);

  const toCanvas = (clientX: number, clientY: number) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * c.width, y: ((clientY - rect.top) / rect.height) * c.height };
  };

  const launch = () => {
    const st = stRef.current;
    if (!st.dragging || st.ball.flying) return;
    st.dragging = false;
    const vx = Math.max(3, Math.min(13, (st.ball.x - st.dragX) * 0.14));
    const vy = Math.max(-14.5, Math.min(-4, (st.ball.y - st.dragY) * 0.14));
    st.ball.vx = vx;
    st.ball.vy = vy;
    st.ball.flying = true;
    soundFX.pop();
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['60s Shootout', 'Endless Streak'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          {mode === '60s Shootout' && <span>Time: <strong className="text-white">{timeLeft}s</strong></span>}
          <span>Streak: <strong className="text-amber-400">{streak}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="relative w-full">
        <canvas
          ref={canvasRef}
          width={440}
          height={320}
          onMouseDown={(e) => { if (!running || stRef.current.ball.flying) return; const p = toCanvas(e.clientX, e.clientY); stRef.current.dragging = true; stRef.current.dragX = p.x; stRef.current.dragY = p.y; }}
          onMouseMove={(e) => { if (!stRef.current.dragging) return; const p = toCanvas(e.clientX, e.clientY); stRef.current.dragX = p.x; stRef.current.dragY = p.y; }}
          onMouseUp={launch}
          onTouchStart={(e) => { if (!running || stRef.current.ball.flying || !e.touches[0]) return; const p = toCanvas(e.touches[0].clientX, e.touches[0].clientY); stRef.current.dragging = true; stRef.current.dragX = p.x; stRef.current.dragY = p.y; }}
          onTouchMove={(e) => { if (!stRef.current.dragging || !e.touches[0]) return; const p = toCanvas(e.touches[0].clientX, e.touches[0].clientY); stRef.current.dragX = p.x; stRef.current.dragY = p.y; }}
          onTouchEnd={launch}
          className="w-full rounded-xl border border-slate-800 cursor-grab touch-none"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-xl gap-3">
            <div className="text-xl font-extrabold text-lime-400">Final Score: {score} pts</div>
            <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Shoot Again</button>
          </div>
        )}
      </div>
      <div className="text-xs text-slate-400">Pull back and release anywhere on the court to arc the basketball into the hoop.</div>
    </div>
  );
};

// ============================================================================
// 6. HOOP ARCADE DASH (Rapid-Fire Moving-Rim Pop-a-Shot)
// ============================================================================
export const HoopArcadeDash: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'45s Pop-a-Shot' | '90s Marathon'>('45s Pop-a-Shot');
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [hoopPos, setHoopPos] = useState(50);
  const [running, setRunning] = useState(false);
  const [flash, setFlash] = useState('');

  const hoopRef = useRef(50);
  const dirRef = useRef(1);
  const scoreRef = useRef(0);

  const start = (m: '45s Pop-a-Shot' | '90s Marathon' = mode) => {
    setMode(m);
    setTimeLeft(m === '90s Marathon' ? 90 : 45);
    setScore(0);
    scoreRef.current = 0;
    setFlash('');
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
          recordGameResult({ gameId: 'hoop-arcade-dash', mode, score: scoreRef.current, unit: 'pts' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    let raf = 0;
    const move = () => {
      const spd = 1.15 + Math.min(1.6, scoreRef.current / 40);
      hoopRef.current += spd * dirRef.current;
      if (hoopRef.current > 86) { hoopRef.current = 86; dirRef.current = -1; }
      if (hoopRef.current < 14) { hoopRef.current = 14; dirRef.current = 1; }
      setHoopPos(hoopRef.current);
      raf = requestAnimationFrame(move);
    };
    raf = requestAnimationFrame(move);
    return () => { clearInterval(t); cancelAnimationFrame(raf); };
  }, [running, mode, recordGameResult]);

  const shootAt = (lanePct: number) => {
    if (!running) return;
    const diff = Math.abs(hoopRef.current - lanePct);
    const mult = timeLeft <= 10 ? 2 : 1;
    if (diff <= 11) {
      const pts = (diff <= 5 ? 3 : 2) * mult;
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setFlash(diff <= 5 ? `SWISH +${pts}!` : `BUCKET +${pts}!`);
      soundFX.success();
    } else {
      setFlash('CLANG! Rim out');
      soundFX.error();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['45s Pop-a-Shot', '90s Marathon'] as const).map((m) => (
            <button key={m} onClick={() => start(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Time: <strong className={timeLeft <= 10 ? 'text-amber-400' : 'text-white'}>{timeLeft}s {timeLeft <= 10 && running ? '(2×!)' : ''}</strong></span>
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
        </div>
      </div>

      <div className="w-full p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="relative h-24 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
          <div className="absolute top-4 -translate-x-1/2 flex flex-col items-center" style={{ left: `${hoopPos}%` }}>
            <div className="w-16 h-9 border-2 border-white rounded bg-slate-800 flex items-end justify-center pb-1">
              <div className="w-6 h-4 border border-orange-400" />
            </div>
            <div className="w-12 h-2 bg-orange-500 rounded-full -mt-1" />
          </div>
          {flash && <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-black text-lime-400">{flash}</div>}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Shoot Left (1)', pct: 22 },
            { label: 'Shoot Center (2)', pct: 50 },
            { label: 'Shoot Right (3)', pct: 78 },
          ].map((btn) => (
            <button
              key={btn.label}
              disabled={!running}
              onClick={() => shootAt(btn.pct)}
              className="py-4 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-95 disabled:opacity-40 text-slate-950 font-black text-xs sm:text-sm"
            >
              🏀 {btn.label}
            </button>
          ))}
        </div>
      </div>

      {!running && (
        <button onClick={() => start(mode)} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          {score > 0 ? `Final Score: ${score} Play Again` : 'Start Pop-a-Shot'}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 7. TABLE TENNIS RALLY (Ping-Pong Spin Rally vs AI / 2P Local)
// ============================================================================
export const TableTennisRally: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'vs AI (Normal)' | 'vs AI (Pro)' | '2 Players Local'>('vs AI (Normal)');
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);

  const stRef = useRef({
    p1Y: 130, p2Y: 130, bx: 220, by: 150, vx: 4.2, vy: 2.4,
    p1: 0, p2: 0, over: false, w: false, s: false, up: false, down: false,
  });

  const reset = useCallback((m = mode) => {
    setMode(m);
    stRef.current = { p1Y: 130, p2Y: 130, bx: 220, by: 150, vx: 4.2, vy: 2.2, p1: 0, p2: 0, over: false, w: false, s: false, up: false, down: false };
    setP1(0);
    setP2(0);
    setWinner(null);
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
            if (st.w) st.p1Y = Math.max(10, st.p1Y - 6);
            if (st.s) st.p1Y = Math.min(c.height - 64, st.p1Y + 6);
            if (mode === '2 Players Local') {
              if (st.up) st.p2Y = Math.max(10, st.p2Y - 6);
              if (st.down) st.p2Y = Math.min(c.height - 64, st.p2Y + 6);
            } else {
              const aiSpd = mode === 'vs AI (Pro)' ? 5.1 : 3.5;
              const center = st.p2Y + 27;
              if (center < st.by - 8) st.p2Y = Math.min(c.height - 64, st.p2Y + aiSpd);
              else if (center > st.by + 8) st.p2Y = Math.max(10, st.p2Y - aiSpd);
            }

            st.bx += st.vx;
            st.by += st.vy;
            if (st.by <= 8 || st.by >= c.height - 8) { st.vy *= -1; soundFX.tick(); }

            if (st.bx <= 24 && st.by >= st.p1Y && st.by <= st.p1Y + 54 && st.vx < 0) {
              st.vx = Math.min(8.5, -st.vx * 1.05);
              st.vy = ((st.by - (st.p1Y + 27)) / 27) * 5.2;
              soundFX.pop();
            }
            if (st.bx >= c.width - 24 && st.by >= st.p2Y && st.by <= st.p2Y + 54 && st.vx > 0) {
              st.vx = Math.max(-8.5, -st.vx * 1.05);
              st.vy = ((st.by - (st.p2Y + 27)) / 27) * 5.2;
              soundFX.pop();
            }

            if (st.bx < 0) {
              st.p2 += 1; setP2(st.p2); soundFX.error();
              st.bx = 220; st.by = 150; st.vx = 4.2; st.vy = (Math.random() - 0.5) * 4;
            } else if (st.bx > c.width) {
              st.p1 += 1; setP1(st.p1); soundFX.success();
              st.bx = 220; st.by = 150; st.vx = -4.2; st.vy = (Math.random() - 0.5) * 4;
            }

            if (st.p1 >= 11 || st.p2 >= 11) {
              st.over = true;
              const win = st.p1 >= 11 ? 'Player 1 Wins!' : mode === '2 Players Local' ? 'Player 2 Wins!' : 'AI Wins!';
              setWinner(win);
              soundFX.victory();
              recordGameResult({ gameId: 'table-tennis-rally', mode, score: st.p1, unit: 'pts' });
            }
          }

          // Table rendering
          ctx.fillStyle = '#0B3B5B';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(c.width / 2, 0); ctx.lineTo(c.width / 2, c.height); ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#A3E635';
          ctx.fillRect(12, st.p1Y, 10, 54);
          ctx.fillStyle = '#FB7185';
          ctx.fillRect(c.width - 22, st.p2Y, 10, 54);

          ctx.beginPath();
          ctx.arc(st.bx, st.by, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#FDE047';
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, recordGameResult]);

  const moveP1 = (clientY: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * c.height;
    stRef.current.p1Y = Math.max(8, Math.min(c.height - 62, y - 27));
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {(['vs AI (Normal)', 'vs AI (Pro)', '2 Players Local'] as const).map((m) => (
            <button key={m} onClick={() => reset(m)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-black">
          <span className="text-lime-400">P1: {p1}</span>
          <span className="text-slate-500"></span>
          <span className="text-rose-400">{mode === '2 Players Local' ? 'P2' : 'AI'}: {p2}</span>
          <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={440}
        height={300}
        onMouseMove={(e) => mode !== '2 Players Local' && moveP1(e.clientY)}
        onTouchMove={(e) => { if (e.touches[0]) moveP1(e.touches[0].clientY); }}
        className="w-full rounded-xl border border-slate-800 touch-none"
      />
      <div className="text-xs text-slate-400">
        {mode === '2 Players Local' ? 'P1: W/S keys P2: Up/Down Arrow keys (First to 11)' : 'Move mouse, touch, or W/S keys to control the lime paddle (First to 11)'}
      </div>
      {winner && (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          {winner} Play Rematch
        </button>
      )}
    </div>
  );
};
