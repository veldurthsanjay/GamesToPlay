import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, parseChallengeParams, pickSeeded } from '../../lib/daily/seed';

// ============================================================================
// 1. FALLING WORDS
// ============================================================================
const FALLING_WORDS_LIST = [
  'spark', 'orbit', 'cloud', 'flame', 'stone', 'river', 'pixel', 'laser', 'swift', 'prism',
  'comet', 'frost', 'blaze', 'pulse', 'quest', 'brave', 'storm', 'gleam', 'vapor', 'ridge',
  'lunar', 'solar', 'steel', 'cedar', 'ember', 'amber', 'nexus', 'delta', 'radar', 'tempo',
  'vector', 'galaxy', 'beacon', 'shield', 'rocket', 'sprint', 'cipher', 'quartz', 'summit', 'meteor',
];

interface FallingWordItem {
  id: number;
  word: string;
  x: number; // %
  y: number; // %
  speed: number;
}

export const FallingWords: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [speedMode, setSpeedMode] = useState<'Chill' | 'Standard' | 'Overdrive'>('Standard');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [items, setItems] = useState<FallingWordItem[]>([]);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [cleared, setCleared] = useState(0);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const baseSpeed = speedMode === 'Chill' ? 0.24 : speedMode === 'Overdrive' ? 0.52 : 0.36;

  const start = (m = speedMode) => {
    setSpeedMode(m);
    setItems([]);
    setInput('');
    setScore(0);
    setShields(3);
    setCleared(0);
    setPhase('playing');
    soundFX.click();
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const spawnMs = speedMode === 'Chill' ? 1900 : speedMode === 'Overdrive' ? 1150 : 1500;
    const spawn = () => {
      const word = FALLING_WORDS_LIST[Math.floor(Math.random() * FALLING_WORDS_LIST.length)];
      setItems((prev) => [
        ...prev,
        {
          id: nextId.current++,
          word,
          x: 10 + Math.random() * 72,
          y: 2,
          speed: baseSpeed + Math.min(0.45, cleared * 0.012),
        },
      ]);
    };
    spawn();
    const sId = window.setInterval(spawn, spawnMs);
    return () => window.clearInterval(sId);
  }, [phase, speedMode, baseSpeed, cleared]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const tick = window.setInterval(() => {
      setItems((prev) => {
        let escaped = 0;
        const alive: FallingWordItem[] = [];
        for (const it of prev) {
          const ny = it.y + it.speed;
          if (ny >= 92) escaped++;
          else alive.push({ ...it, y: ny });
        }
        if (escaped > 0) {
          soundFX.error();
          setShields((sh) => {
            const left = sh - escaped;
            if (left <= 0) setPhase('over');
            return Math.max(0, left);
          });
        }
        return alive;
      });
    }, 45);
    return () => window.clearInterval(tick);
  }, [phase]);

  useEffect(() => {
    if (phase === 'over' && score > 0) {
      recordGameResult({ gameId: 'falling-words', mode: speedMode, score, unit: 'pts' });
    }
  }, [phase, score, speedMode, recordGameResult]);

  const handleTyping = (val: string) => {
    const clean = val.trim().toLowerCase();
    const match = items
      .filter((it) => it.word === clean)
      .sort((a, b) => b.y - a.y)[0];

    if (match) {
      setItems((prev) => prev.filter((it) => it.id !== match.id));
      setScore((s) => s + match.word.length * 15);
      setCleared((c) => c + 1);
      setInput('');
      soundFX.pop();
    } else {
      setInput(clean);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['Chill', 'Standard', 'Overdrive'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => start(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                speedMode === m ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex gap-4 font-mono text-xs sm:text-sm">
          <span>Shields: <strong className="text-rose-400">{'♥'.repeat(shields)}</strong></span>
          <span>Score: <strong className="text-[var(--accent)]">{score}</strong></span>
        </div>
      </div>

      <div className="relative h-80 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[#0A101D]">
        {phase === 'ready' && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="text-sm text-slate-300">Type falling words before they hit the bottom laser barrier!</p>
            <button
              type="button"
              onClick={() => start(speedMode)}
              className="mt-4 rounded-xl bg-[#A3E635] px-6 py-2.5 font-display text-sm font-bold text-[#0D1321]"
            >
              Launch Wave
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="flex h-full flex-col items-center justify-center bg-[#0A101D]/90 p-6 text-center">
            <p className="font-display text-2xl font-bold text-[#A3E635]">{score} pts</p>
            <p className="mt-1 text-xs text-slate-300">{cleared} words cleared</p>
            <button
              type="button"
              onClick={() => start(speedMode)}
              className="mt-4 rounded-lg bg-[#A3E635] px-5 py-2 text-sm font-bold text-[#0D1321]"
            >
              Play Again
            </button>
          </div>
        )}

        {phase === 'playing' &&
          items.map((it) => {
            const locked = input.length > 0 && it.word.startsWith(input);
            return (
              <div
                key={it.id}
                style={{ left: `${it.x}%`, top: `${it.y}%` }}
                className={`absolute rounded-lg border px-2.5 py-1 font-mono text-sm font-bold shadow ${
                  locked
                    ? 'border-[#A3E635] bg-[#A3E635]/20 text-white'
                    : 'border-slate-600 bg-[#151E2F] text-slate-100'
                }`}
              >
                {locked ? (
                  <>
                    <span className="text-[#A3E635]">{it.word.slice(0, input.length)}</span>
                    <span>{it.word.slice(input.length)}</span>
                  </>
                ) : (
                  it.word
                )}
              </div>
            );
          })}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-rose-500/70" />
      </div>

      <input
        ref={inputRef}
        type="text"
        value={input}
        disabled={phase !== 'playing'}
        onChange={(e) => handleTyping(e.target.value)}
        placeholder="Type any falling word to clear it..."
        autoComplete="off"
        spellCheck={false}
        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
      />
    </div>
  );
};

// ============================================================================
// 2. SPELLING CHALLENGE
// ============================================================================
const SPELLING_SETS: Record<string, { hint: string; correct: string; decoys: [string, string, string] }[]> = {
  Everyday: [
    { hint: 'A date marked on a wall chart', correct: 'calendar', decoys: ['calender', 'calandar', 'callendar'] },
    { hint: 'Happening clearly and without doubt', correct: 'definitely', decoys: ['definately', 'definetely', 'definatly'] },
    { hint: 'To divide into distinct parts', correct: 'separate', decoys: ['seperate', 'separete', 'seprate'] },
    { hint: 'Received gladly in a hotel or room', correct: 'accommodate', decoys: ['accomodate', 'acommodate', 'accommadate'] },
    { hint: 'Essential and required', correct: 'necessary', decoys: ['neccessary', 'necesary', 'neccesary'] },
    { hint: 'A building serving meals to diners', correct: 'restaurant', decoys: ['restaraunt', 'resturant', 'resteraunt'] },
    { hint: 'Right after today', correct: 'tomorrow', decoys: ['tommorrow', 'tomorow', 'tommorow'] },
    { hint: 'To get something sent to you', correct: 'receive', decoys: ['recieve', 'receeve', 'recive'] },
  ],
  Academic: [
    { hint: 'An event or incident happening', correct: 'occurrence', decoys: ['occurence', 'ocurrence', 'occurrance'] },
    { hint: 'A period of one thousand years', correct: 'millennium', decoys: ['millenium', 'milennium', 'millennuim'] },
    { hint: 'A question survey distributed to groups', correct: 'questionnaire', decoys: ['questionaire', 'questionnare', 'questioniare'] },
    { hint: 'Careful, thorough, and principled', correct: 'conscientious', decoys: ['consciencious', 'consientious', 'conscentious'] },
    { hint: 'Maintenance and routine care', correct: 'maintenance', decoys: ['maintainance', 'maintenence', 'maintnance'] },
    { hint: 'Widespread agreement among a group', correct: 'consensus', decoys: ['concensus', 'consencus', 'consenssus'] },
    { hint: 'A distinctive quality or feature', correct: 'privilege', decoys: ['priviledge', 'privelege', 'privilage'] },
    { hint: 'Steady perseverance despite difficulty', correct: 'persistence', decoys: ['persistance', 'persestence', 'percistence'] },
  ],
  'Spelling Bee': [
    { hint: 'A swirling mass of water or air', correct: 'maelstrom', decoys: ['malestrom', 'maelstrum', 'mailstrom'] },
    { hint: 'Sounding sweetly musical and smooth', correct: 'mellifluous', decoys: ['melifluous', 'melliflous', 'mellifluos'] },
    { hint: 'Lasting for only a very brief time', correct: 'ephemeral', decoys: ['ephemerel', 'efemeral', 'ephemiral'] },
    { hint: 'A person with refined taste in fine arts', correct: 'connoisseur', decoys: ['connoiseur', 'conoisseur', 'connoissur'] },
    { hint: 'Found everywhere at the same time', correct: 'ubiquitous', decoys: ['ubiqitous', 'ubikuitous', 'ubiquitius'] },
    { hint: 'To make an already bad issue worse', correct: 'exacerbate', decoys: ['exaserbate', 'exaccerbate', 'exascerbate'] },
    { hint: 'Clear and easy to understand', correct: 'perspicuous', decoys: ['perspicous', 'perspicious', 'perspicuos'] },
    { hint: 'Cheerfully energetic and bubbly', correct: 'effervescent', decoys: ['efervescent', 'effervesent', 'effirvescent'] },
  ],
};

export const SpellingChallenge: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [tier, setTier] = useState<string>('Everyday');
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const items = SPELLING_SETS[tier];
  const current = items[idx];

  const options = useMemo(
    () => [current.correct, ...current.decoys].sort(),
    [current]
  );

  const reset = (nextTier = tier) => {
    setTier(nextTier);
    setIdx(0);
    setScore(0);
    setStreak(0);
    setPicked(null);
    setDone(false);
  };

  const choose = (word: string) => {
    if (picked) return;
    setPicked(word);
    const ok = word === current.correct;
    const nextScore = ok ? score + 100 + streak * 20 : score;
    setScore(nextScore);
    setStreak(ok ? streak + 1 : 0);
    if (ok) soundFX.success();
    else soundFX.error();

    setTimeout(() => {
      if (idx + 1 >= items.length) {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'spelling-challenge', mode: tier, score: nextScore, unit: 'pts' });
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 800);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {Object.keys(SPELLING_SETS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => reset(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tier === k ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {Math.min(idx + 1, items.length)}/{items.length} · <strong className="text-[var(--accent)]">{score} pts</strong>
        </span>
      </div>

      {done ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-main)] p-8">
          <p className="font-mono text-3xl font-bold text-[var(--accent)]">{score} pts</p>
          <button
            type="button"
            onClick={() => reset(tier)}
            className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6">
          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Clue</p>
          <p className="font-display text-lg font-bold text-[var(--text-primary)]">{current.hint}</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {options.map((w) => {
              const isRight = w === current.correct;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => choose(w)}
                  className={`h-12 rounded-xl border font-mono text-base font-bold transition-colors ${
                    !picked
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      : isRight
                        ? 'border-[var(--status-success)] bg-[var(--status-success)]/20 text-[var(--status-success)]'
                        : picked === w
                          ? 'border-[var(--status-error)] bg-[var(--status-error)]/20 text-[var(--status-error)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)]'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. ANAGRAMS
// ============================================================================
const ANAGRAM_RACKS = [
  {
    letters: 'PLANETS',
    valid: ['planets', 'planet', 'plates', 'plants', 'staple', 'pastel', 'petals', 'plate', 'plant', 'plane', 'slate', 'stale', 'steal', 'tales', 'least', 'panel', 'leans', 'spent', 'slept', 'plan', 'pane', 'pale', 'late', 'lane', 'last', 'salt', 'seat', 'sent', 'nest', 'neat', 'east', 'step', 'pest', 'seal', 'sale', 'tale', 'tape', 'ant', 'pan', 'pen', 'pet', 'pat', 'sat', 'set', 'sea', 'tea', 'ten', 'net', 'tap', 'lap', 'nap', 'ape', 'ate', 'eat'],
  },
  {
    letters: 'STREAMS',
    valid: ['streams', 'masters', 'stream', 'master', 'smarts', 'assert', 'stares', 'tears', 'rates', 'steam', 'teams', 'meats', 'smart', 'stars', 'stare', 'rests', 'seats', 'seams', 'mares', 'arm', 'art', 'ate', 'ear', 'eat', 'era', 'mat', 'met', 'ram', 'rat', 'sat', 'sea', 'set', 'tar', 'tea', 'star', 'rate', 'tear', 'team', 'meat', 'seat', 'seam', 'same', 'rest', 'east', 'arts', 'arms', 'mars', 'mare', 'mast', 'stem', 'term', 'tram'],
  },
  {
    letters: 'GARDENS',
    valid: ['gardens', 'dangers', 'garden', 'danger', 'gander', 'ranged', 'grades', 'grand', 'grade', 'range', 'anger', 'gears', 'snare', 'reads', 'dares', 'sands', 'rends', 'near', 'read', 'dear', 'dare', 'gear', 'sage', 'sand', 'send', 'rang', 'drag', 'rags', 'ears', 'eras', 'aged', 'ages', 'and', 'are', 'age', 'den', 'ear', 'end', 'era', 'nag', 'rag', 'ran', 'red', 'sad', 'sea'],
  },
];

export const Anagrams: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [rackIdx, setRackIdx] = useState(0);
  const [tiles, setTiles] = useState<string[]>(() => ANAGRAM_RACKS[0].letters.split(''));
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);

  const rack = ANAGRAM_RACKS[rackIdx % ANAGRAM_RACKS.length];

  const resetRack = (nextIdx = rackIdx) => {
    const r = ANAGRAM_RACKS[nextIdx % ANAGRAM_RACKS.length];
    setRackIdx(nextIdx);
    setTiles(r.letters.split(''));
    setUsedIndices([]);
    setFound([]);
    setScore(0);
    setTimeLeft(90);
    setMsg('');
    setDone(false);
  };

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setDone(true);
          soundFX.victory();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [done]);

  useEffect(() => {
    if (done && score > 0) {
      recordGameResult({ gameId: 'anagrams', mode: '90s Classic', score, unit: 'pts' });
    }
  }, [done, score, recordGameResult]);

  const currentWord = usedIndices.map((i) => tiles[i]).join('').toLowerCase();

  const submit = useCallback(() => {
    if (done || currentWord.length < 3) return;
    if (found.includes(currentWord)) {
      setMsg('Already found!');
      setUsedIndices([]);
      soundFX.error();
      return;
    }
    if (rack.valid.includes(currentWord)) {
      const pts =
        currentWord.length === 7 ? 250 : currentWord.length === 6 ? 100 : currentWord.length === 5 ? 50 : currentWord.length === 4 ? 25 : 10;
      setFound((f) => [currentWord, ...f]);
      setScore((s) => s + pts);
      setMsg(`+${pts} pts (${currentWord.toUpperCase()})`);
      setUsedIndices([]);
      soundFX.success();
    } else {
      setMsg('Not in rack word list');
      setUsedIndices([]);
      soundFX.error();
    }
  }, [done, currentWord, found, rack.valid]);

  const shuffleTiles = () => {
    setUsedIndices([]);
    setTiles((t) => [...t].sort(() => Math.random() - 0.5));
    soundFX.tick();
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 text-center">
      <div className="flex items-center justify-between font-mono text-sm">
        <span>Time: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
        <span>Found: <strong>{found.length}/{rack.valid.length}</strong></span>
        <span>Score: <strong className="text-[var(--accent)]">{score}</strong></span>
      </div>

      <div className="min-h-14 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] px-4 py-3 font-mono text-2xl font-bold tracking-[0.25em] text-[var(--text-primary)]">
        {currentWord.toUpperCase() || <span className="text-sm tracking-normal text-[var(--text-muted)]">Tap tiles below to build words (3+ letters)</span>}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {tiles.map((ch, idx) => {
          const used = usedIndices.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={used || done}
              onClick={() => {
                setUsedIndices((u) => [...u, idx]);
                soundFX.tick();
              }}
              className={`flex h-13 w-11 items-center justify-center rounded-xl border font-mono text-xl font-bold transition-all sm:h-14 sm:w-12 ${
                used
                  ? 'border-transparent bg-[var(--bg-elevated)]/40 text-transparent'
                  : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={submit} disabled={done} className="rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-bold text-[var(--accent-fg)]">
          Submit
        </button>
        <button type="button" onClick={() => setUsedIndices((u) => u.slice(0, -1))} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold">
          Backspace
        </button>
        <button type="button" onClick={shuffleTiles} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold">
          Shuffle
        </button>
        <button type="button" onClick={() => resetRack(rackIdx + 1)} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold">
          New Rack
        </button>
      </div>

      {msg && <p className="text-xs font-semibold text-[var(--accent)]">{msg}</p>}

      {found.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
          {found.map((w) => (
            <span key={w} className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-semibold uppercase text-[var(--text-primary)]">
              {w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. WORD CHAIN
// ============================================================================
const CHAIN_DICT = [
  'apple', 'eagle', 'earth', 'heart', 'tiger', 'river', 'robot', 'train', 'night', 'table',
  'ember', 'radio', 'ocean', 'north', 'house', 'energy', 'yellow', 'water', 'radar', 'rocket',
  'tower', 'rain', 'nest', 'tree', 'echo', 'orbit', 'track', 'kite', 'east', 'time',
  'edge', 'emerald', 'dream', 'music', 'cloud', 'delta', 'amber', 'ridge', 'engine', 'eclipse',
  'stone', 'island', 'dolphin', 'nebula', 'anchor', 'rabbit', 'tunnel', 'lantern', 'nectar', 'ripple',
  'laser', 'raven', 'ninja', 'acorn', 'north', 'harbor', 'quartz', 'zephyr', 'rally', 'yacht',
  'tempo', 'oasis', 'spark', 'knight', 'thunder', 'radius', 'summit', 'timber', 'radius', 'silver',
  'voyage', 'garden', 'noble', 'falcon', 'mango', 'olive', 'panda', 'quilt', 'umbra', 'velvet',
  'whale', 'xenon', 'zebra', 'badge', 'cabin', 'comet', 'frost', 'glacier', 'horizon', 'jungle',
  'kernel', 'lagoon', 'magnet', 'noodle', 'orange', 'planet', 'quest', 'saddle', 'trophy', 'vector',
];

export const WordChain: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [chain, setChain] = useState<string[]>(['planet']);
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(15);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const lastWord = chain[chain.length - 1];
  const requiredChar = lastWord[lastWord.length - 1];

  useEffect(() => {
    if (over) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setOver(true);
          soundFX.error();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [over]);

  useEffect(() => {
    if (over && chain.length > 1) {
      recordGameResult({ gameId: 'word-chain', mode: 'Standard (15s)', score: Math.floor((chain.length - 1) / 2), unit: 'words' });
    }
  }, [over, chain.length, recordGameResult]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (over) return;
    const w = input.trim().toLowerCase();
    if (!/^[a-z]{3,}$/.test(w)) {
      setError('Enter a valid English word (3+ letters).');
      soundFX.error();
      return;
    }
    if (w[0] !== requiredChar) {
      setError(`Word must start with "${requiredChar.toUpperCase()}".`);
      soundFX.error();
      return;
    }
    if (chain.includes(w)) {
      setError('That word was already used in this chain!');
      soundFX.error();
      return;
    }

    soundFX.success();
    const nextNeed = w[w.length - 1];
    const botReply = CHAIN_DICT.find((cw) => cw[0] === nextNeed && !chain.includes(cw) && cw !== w);
    const updated = botReply ? [...chain, w, botReply] : [...chain, w];
    setChain(updated);
    setInput('');
    setError('');
    setTimeLeft(15);
  };

  const reset = () => {
    setChain([CHAIN_DICT[Math.floor(Math.random() * CHAIN_DICT.length)]]);
    setInput('');
    setTimeLeft(15);
    setError('');
    setOver(false);
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 text-center">
      <div className="flex items-center justify-between font-mono text-sm">
        <span>Turn Timer: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
        <span>Links: <strong>{chain.length}</strong></span>
      </div>

      <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-6">
        <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Current Word</p>
        <p className="mt-1 font-display text-3xl font-bold uppercase tracking-wider text-[var(--text-primary)]">
          {lastWord.slice(0, -1)}
          <span className="text-[var(--accent)]">{requiredChar}</span>
        </p>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Next word must start with <strong className="text-[var(--accent)]">{requiredChar.toUpperCase()}</strong>
        </p>
      </div>

      {over ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)] p-6">
          <p className="font-display text-xl font-bold text-[var(--accent)]">Chain Complete {chain.length} Words!</p>
          <button type="button" onClick={reset} className="mt-3 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-bold text-[var(--accent-fg)]">
            Start New Chain
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Type a word starting with ${requiredChar.toUpperCase()}...`}
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button type="submit" className="rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)]">
            Link
          </button>
        </form>
      )}

      {error && <p className="text-xs font-medium text-[var(--status-error)]">{error}</p>}

      <div className="flex flex-wrap justify-center gap-1.5">
        {chain.slice(-10).map((w, i) => (
          <span key={`${w}-${i}`} className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-xs uppercase text-[var(--text-secondary)]">
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 5. DAILY WORD PUZZLE (CLUED 5-LETTER DAILY PUZZLE)
// ============================================================================
const DAILY_CLUED_WORDS = [
  { word: 'ORBIT', clue: 'Space & Astronomy curved path around a planet or star' },
  { word: 'FLAME', clue: 'Nature & Fire bright glowing tongue of light and heat' },
  { word: 'PRISM', clue: 'Science & Optics glass shape that splits light into a rainbow' },
  { word: 'CHESS', clue: 'Classic Board 64-square royal strategy game' },
  { word: 'PIANO', clue: 'Music 88-key acoustic keyboard instrument' },
  { word: 'CEDAR', clue: 'Botany fragrant evergreen timber tree' },
  { word: 'DELTA', clue: 'Geography triangle-shaped river mouth meeting the sea' },
  { word: 'QUART', clue: 'Measurement quarter of a gallon' },
  { word: 'STORM', clue: 'Weather strong wind accompanied by rain or thunder' },
  { word: 'SPARK', clue: 'Energy tiny glowing flash that starts a fire' },
  { word: 'AMBER', clue: 'Gemstone warm golden fossilized tree resin' },
  { word: 'SWIFT', clue: 'Speed moving rapidly and smoothly' },
  { word: 'CLOUD', clue: 'Sky floating condensation high in the atmosphere' },
  { word: 'TRAIL', clue: 'Outdoors winding hiking path through nature' },
];

export const DailyWordPuzzle: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const location = useLocation();
  const params = useMemo(() => parseChallengeParams(location.search), [location.search]);

  const [isDaily, setIsDaily] = useState(params.daily !== false);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const entry = useMemo(() => {
    if (isDaily) return pickSeeded(DAILY_CLUED_WORDS, createDailyRng('daily-word-puzzle'));
    return DAILY_CLUED_WORDS[practiceIdx % DAILY_CLUED_WORDS.length];
  }, [isDaily, practiceIdx]);

  const target = entry.word;

  const submitGuess = useCallback(() => {
    if (status !== 'playing' || current.length !== 5) return;
    const g = current.toUpperCase();
    const nextGuesses = [...guesses, g];
    setGuesses(nextGuesses);
    setCurrent('');

    if (g === target) {
      setStatus('won');
      soundFX.victory();
      const score = (7 - nextGuesses.length) * 100;
      recordGameResult({
        gameId: 'daily-word-puzzle',
        mode: isDaily ? 'Daily Puzzle' : 'Bonus Practice',
        score,
        unit: 'pts',
        isDaily,
      });
    } else if (nextGuesses.length >= 6) {
      setStatus('lost');
      soundFX.error();
    } else {
      soundFX.click();
    }
  }, [status, current, guesses, target, isDaily, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== 'playing') return;
      if (e.key === 'Enter') submitGuess();
      else if (e.key === 'Backspace') setCurrent((c) => c.slice(0, -1));
      else if (/^[a-zA-Z]$/.test(e.key) && current.length < 5) {
        setCurrent((c) => c + e.key.toUpperCase());
        soundFX.tick();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, current, submitGuess]);

  const reset = (dailyMode: boolean) => {
    setIsDaily(dailyMode);
    if (!dailyMode) setPracticeIdx((p) => p + 1);
    setGuesses([]);
    setCurrent('');
    setStatus('playing');
  };

  const getTileColor = (ch: string, col: number) => {
    if (target[col] === ch) return 'border-emerald-500 bg-emerald-500 text-[#0D1321]';
    if (target.includes(ch)) return 'border-amber-400 bg-amber-400 text-[#0D1321]';
    return 'border-slate-600 bg-slate-700 text-white';
  };

  return (
    <div className="mx-auto max-w-md space-y-4 text-center">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => reset(true)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
          }`}
        >
          Today&rsquo;s Puzzle
        </button>
        <button
          type="button"
          onClick={() => reset(false)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            !isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
          }`}
        >
          Bonus Practice
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <strong className="text-[var(--accent)]">Clue:</strong> {entry.clue}
      </div>

      <div className="mx-auto grid max-w-[300px] gap-2">
        {Array.from({ length: 6 }).map((_, r) => {
          const g = guesses[r];
          const isCurrent = r === guesses.length && status === 'playing';
          const rowStr = g ?? (isCurrent ? current : '');
          return (
            <div key={r} className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((__, c) => {
                const ch = rowStr[c] || '';
                return (
                  <div
                    key={c}
                    className={`flex aspect-square items-center justify-center rounded-lg border-2 font-mono text-xl font-bold ${
                      g
                        ? getTileColor(ch, c)
                        : ch
                          ? 'border-[var(--accent)] bg-[var(--bg-main)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-main)]'
                    }`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Compact On-Screen Keyboard */}
      <div className="space-y-1.5 pt-1">
        {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, ri) => (
          <div key={ri} className="flex justify-center gap-1">
            {ri === 2 && (
              <button
                type="button"
                onClick={submitGuess}
                className="rounded-md bg-[var(--accent)] px-2.5 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
              >
                ENTER
              </button>
            )}
            {row.split('').map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => status === 'playing' && current.length < 5 && setCurrent((c) => c + ch)}
                className="min-w-7 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 font-mono text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] sm:min-w-8"
              >
                {ch}
              </button>
            ))}
            {ri === 2 && (
              <button
                type="button"
                onClick={() => setCurrent((c) => c.slice(0, -1))}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2.5 text-xs font-bold text-[var(--text-secondary)]"
              >
                DEL
              </button>
            )}
          </div>
        ))}
      </div>

      {status !== 'playing' && (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)] p-4">
          <p className="font-display text-base font-bold text-[var(--accent)]">
            {status === 'won' ? `Solved in ${guesses.length}/6!` : `The word was ${target}`}
          </p>
          <button
            type="button"
            onClick={() => reset(false)}
            className="mt-2.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
          >
            Play Bonus Puzzle
          </button>
        </div>
      )}
    </div>
  );
};
