import React, { useState, useMemo } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. WORLD CAPITALS QUIZ
// ============================================================================
const CAPITALS = [
  { country: 'Japan', capital: 'Tokyo', region: 'asia-africa' },
  { country: 'France', capital: 'Paris', region: 'europe-americas' },
  { country: 'Brazil', capital: 'Brasília', region: 'europe-americas' },
  { country: 'Australia', capital: 'Canberra', region: 'asia-africa' },
  { country: 'Canada', capital: 'Ottawa', region: 'europe-americas' },
  { country: 'Egypt', capital: 'Cairo', region: 'asia-africa' },
  { country: 'India', capital: 'New Delhi', region: 'asia-africa' },
  { country: 'South Korea', capital: 'Seoul', region: 'asia-africa' },
  { country: 'Spain', capital: 'Madrid', region: 'europe-americas' },
  { country: 'Argentina', capital: 'Buenos Aires', region: 'europe-americas' },
  { country: 'Kenya', capital: 'Nairobi', region: 'asia-africa' },
  { country: 'Norway', capital: 'Oslo', region: 'europe-americas' },
  { country: 'Thailand', capital: 'Bangkok', region: 'asia-africa' },
  { country: 'Switzerland', capital: 'Bern', region: 'europe-americas' },
  { country: 'Morocco', capital: 'Rabat', region: 'asia-africa' },
  { country: 'Peru', capital: 'Lima', region: 'europe-americas' },
  { country: 'Vietnam', capital: 'Hanoi', region: 'asia-africa' },
  { country: 'Portugal', capital: 'Lisbon', region: 'europe-americas' },
  { country: 'Turkey', capital: 'Ankara', region: 'asia-africa' },
  { country: 'Poland', capital: 'Warsaw', region: 'europe-americas' },
];

export const WorldCapitalsQuiz: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'World Mix (12 Qs)' | 'Europe & Americas' | 'Asia & Africa'>('World Mix (12 Qs)');

  const buildDeck = (m: typeof mode) => {
    const filtered = m === 'World Mix (12 Qs)'
      ? CAPITALS
      : CAPITALS.filter((c) => c.region === (m === 'Europe & Americas' ? 'europe-americas' : 'asia-africa'));
    return [...filtered].sort(() => Math.random() - 0.5).slice(0, Math.min(12, filtered.length));
  };

  const [deck, setDeck] = useState(() => buildDeck('World Mix (12 Qs)'));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cur = deck[idx];
  const options = useMemo(() => {
    if (!cur) return [];
    const others = CAPITALS.filter((c) => c.capital !== cur.capital).sort(() => Math.random() - 0.5).slice(0, 3).map((c) => c.capital);
    return [cur.capital, ...others].sort(() => Math.random() - 0.5);
  }, [cur]);

  const reset = (m: typeof mode = mode) => {
    setMode(m); setDeck(buildDeck(m)); setIdx(0); setScore(0); setPicked(null); setDone(false);
    soundFX.click();
  };

  const choose = (ans: string) => {
    if (picked || done) return;
    setPicked(ans);
    const ok = ans === cur.capital;
    const nextScore = score + (ok ? 100 : 0);
    setScore(nextScore);
    if (ok) soundFX.success(); else soundFX.error();
    setTimeout(() => {
      if (idx + 1 >= deck.length) {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'world-capitals-quiz', mode, score: nextScore, unit: 'pts' });
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 650);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['World Mix (12 Qs)', 'Europe & Americas', 'Asia & Africa'] as const).map((m) => (
          <button key={m} onClick={() => reset(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center gap-5 text-sm font-bold text-slate-300">
        <span>Question: <strong className="text-white">{Math.min(idx + 1, deck.length)}/{deck.length}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done && cur ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">What is the capital of</div>
          <div className="text-3xl font-black text-white">{cur.country}?</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {options.map((opt) => {
              const showRight = picked && opt === cur.capital;
              const showWrong = picked === opt && opt !== cur.capital;
              return (
                <button
                  key={opt}
                  onClick={() => choose(opt)}
                  className={`py-3.5 px-4 rounded-xl font-bold text-sm border transition-colors ${
                    showRight ? 'bg-lime-400 text-slate-950 border-lime-300' : showWrong ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">Final Score: {score} / {deck.length * 100}</div>
          <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play Quiz Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. SCIENCE TRIVIA
// ============================================================================
const SCIENCE_QS = [
  { q: 'Which planet has the most prominent ring system in our solar system?', a: 'Saturn', opts: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], fact: 'Saturn’s bright rings are made primarily of water ice and rocky debris.' },
  { q: 'What is the chemical symbol for Gold?', a: 'Au', opts: ['Ag', 'Gd', 'Au', 'Go'], fact: 'Au derives from the Latin word aurum, meaning shining dawn.' },
  { q: 'Which gas makes up approximately 78% of Earth’s atmosphere?', a: 'Nitrogen', opts: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'], fact: 'Nitrogen is ~78%, while oxygen accounts for roughly 21%.' },
  { q: 'What is the powerhouse organelle responsible for producing ATP in cells?', a: 'Mitochondria', opts: ['Ribosome', 'Nucleus', 'Mitochondria', 'Golgi body'], fact: 'Mitochondria convert nutrients into usable cellular energy (ATP).' },
  { q: 'At what temperature are Celsius and Fahrenheit equal?', a: '-40°', opts: ['0°', '-32°', '-40°', '-18°'], fact: 'Both scales intersect at exactly −40 degrees.' },
  { q: 'Which blood cells carry oxygen from the lungs throughout the body?', a: 'Red blood cells', opts: ['White blood cells', 'Platelets', 'Red blood cells', 'Plasma cells'], fact: 'Hemoglobin inside red blood cells binds oxygen molecules.' },
  { q: 'What is the hardest naturally occurring mineral on the Mohs scale?', a: 'Diamond', opts: ['Quartz', 'Topaz', 'Corundum', 'Diamond'], fact: 'Diamond sits at 10 on the Mohs hardness scale.' },
  { q: 'Approximately how long does sunlight take to reach Earth?', a: '8 minutes', opts: ['8 seconds', '8 minutes', '45 minutes', '2 hours'], fact: 'Light travels ~150 million km from the Sun in about 8 minutes 20 seconds.' },
  { q: 'Which part of the human brain regulates balance and coordination?', a: 'Cerebellum', opts: ['Cerebellum', 'Hippocampus', 'Medulla', 'Thalamus'], fact: 'The cerebellum coordinates fine motor control and posture.' },
  { q: 'What force keeps planets in orbit around the Sun?', a: 'Gravity', opts: ['Magnetism', 'Friction', 'Gravity', 'Nuclear strong force'], fact: 'Gravitational attraction bends each planet’s forward inertia into an orbit.' },
  { q: 'Which element has atomic number 1?', a: 'Hydrogen', opts: ['Helium', 'Hydrogen', 'Lithium', 'Carbon'], fact: 'Hydrogen has a single proton in its nucleus.' },
  { q: 'Sound travels fastest through which medium?', a: 'Steel (solid)', opts: ['Air', 'Vacuum', 'Water', 'Steel (solid)'], fact: 'Tightly packed atoms in solids transmit vibrations much faster than gases.' },
];

export const ScienceTrivia: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [deck, setDeck] = useState(() => [...SCIENCE_QS].sort(() => Math.random() - 0.5).slice(0, 10));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cur = deck[idx];
  const reset = () => {
    setDeck([...SCIENCE_QS].sort(() => Math.random() - 0.5).slice(0, 10));
    setIdx(0); setScore(0); setPicked(null); setDone(false);
    soundFX.click();
  };

  const select = (opt: string) => {
    if (picked || done) return;
    setPicked(opt);
    const ok = opt === cur.a;
    const ns = score + (ok ? 100 : 0);
    setScore(ns);
    if (ok) soundFX.success(); else soundFX.error();
    if (idx + 1 >= deck.length) {
      setTimeout(() => {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'science-trivia', mode: '10-Question Round', score: ns, unit: 'pts' });
      }, 1100);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Question <strong className="text-white">{Math.min(idx + 1, deck.length)}/{deck.length}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done && cur ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="text-lg font-extrabold text-white leading-snug">{cur.q}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cur.opts.map((opt) => (
              <button
                key={opt}
                onClick={() => select(opt)}
                className={`py-3 px-4 rounded-xl text-sm font-bold border text-left transition-colors ${
                  picked && opt === cur.a
                    ? 'bg-lime-400 text-slate-950 border-lime-300'
                    : picked === opt
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          {picked && idx + 1 < deck.length && (
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800">
              <p className="text-xs text-sky-300">{cur.fact}</p>
              <button onClick={() => { setIdx((i) => i + 1); setPicked(null); soundFX.tick(); }} className="px-4 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs shrink-0">
                Next Question →
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">Science Score: {score} / 1000</div>
          <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. FLAG MATCHER (Clean Geometric SVG World Flag Recognition)
// ============================================================================
interface FlagItem { country: string; render: () => React.ReactNode; }

const FLAGS: FlagItem[] = [
  { country: 'Japan', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="60" fill="#fff" /><circle cx="45" cy="30" r="16" fill="#BC002D" /></svg> },
  { country: 'France', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="30" height="60" fill="#002395" /><rect x="30" width="30" height="60" fill="#fff" /><rect x="60" width="30" height="60" fill="#ED2939" /></svg> },
  { country: 'Germany', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="20" fill="#000" /><rect y="20" width="90" height="20" fill="#DD0000" /><rect y="40" width="90" height="20" fill="#FFCE00" /></svg> },
  { country: 'Italy', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="30" height="60" fill="#009246" /><rect x="30" width="30" height="60" fill="#fff" /><rect x="60" width="30" height="60" fill="#CE2B37" /></svg> },
  { country: 'Sweden', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="60" fill="#006AA7" /><rect x="26" width="12" height="60" fill="#FECC00" /><rect y="24" width="90" height="12" fill="#FECC00" /></svg> },
  { country: 'Switzerland', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="60" fill="#D52B1E" /><rect x="39" y="13" width="12" height="34" fill="#fff" /><rect x="28" y="24" width="34" height="12" fill="#fff" /></svg> },
  { country: 'India', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="20" fill="#FF9933" /><rect y="20" width="90" height="20" fill="#fff" /><rect y="40" width="90" height="20" fill="#138808" /><circle cx="45" cy="30" r="7" fill="none" stroke="#000080" strokeWidth="2" /></svg> },
  { country: 'Ukraine', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="30" fill="#005BBB" /><rect y="30" width="90" height="30" fill="#FFD500" /></svg> },
  { country: 'Ireland', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="30" height="60" fill="#169B62" /><rect x="30" width="30" height="60" fill="#fff" /><rect x="60" width="30" height="60" fill="#FF883E" /></svg> },
  { country: 'Belgium', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="30" height="60" fill="#000" /><rect x="30" width="30" height="60" fill="#FAE042" /><rect x="60" width="30" height="60" fill="#ED2939" /></svg> },
  { country: 'Austria', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="20" fill="#ED2939" /><rect y="20" width="90" height="20" fill="#fff" /><rect y="40" width="90" height="20" fill="#ED2939" /></svg> },
  { country: 'Bangladesh', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="60" fill="#006A4E" /><circle cx="41" cy="30" r="15" fill="#F42A41" /></svg> },
  { country: 'Finland', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="60" fill="#fff" /><rect x="26" width="14" height="60" fill="#003580" /><rect y="23" width="90" height="14" fill="#003580" /></svg> },
  { country: 'Poland', render: () => <svg viewBox="0 0 90 60" className="w-full h-full"><rect width="90" height="30" fill="#fff" /><rect y="30" width="90" height="30" fill="#DC143C" /></svg> },
];

export const FlagMatcher: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [deck, setDeck] = useState(() => [...FLAGS].sort(() => Math.random() - 0.5).slice(0, 12));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cur = deck[idx];
  const opts = useMemo(() => {
    if (!cur) return [];
    const others = FLAGS.filter((f) => f.country !== cur.country).sort(() => Math.random() - 0.5).slice(0, 3).map((f) => f.country);
    return [cur.country, ...others].sort(() => Math.random() - 0.5);
  }, [cur]);

  const reset = () => {
    setDeck([...FLAGS].sort(() => Math.random() - 0.5).slice(0, 12));
    setIdx(0); setScore(0); setPicked(null); setDone(false);
    soundFX.click();
  };

  const answer = (country: string) => {
    if (picked || done) return;
    setPicked(country);
    const ok = country === cur.country;
    const ns = score + (ok ? 100 : 0);
    setScore(ns);
    if (ok) soundFX.success(); else soundFX.error();
    setTimeout(() => {
      if (idx + 1 >= deck.length) {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'flag-matcher', mode: '12-Flag Sprint', score: ns, unit: 'pts' });
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 600);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Flag <strong className="text-white">{Math.min(idx + 1, deck.length)}/{deck.length}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done && cur ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center gap-5">
          <div className="w-48 h-32 rounded-xl overflow-hidden border-2 border-slate-700 shadow-lg">{cur.render()}</div>
          <div className="grid grid-cols-2 gap-2.5 w-full">
            {opts.map((c) => (
              <button
                key={c}
                onClick={() => answer(c)}
                className={`py-3 rounded-xl font-bold text-sm border transition-colors ${
                  picked && c === cur.country ? 'bg-lime-400 text-slate-950 border-lime-300' : picked === c ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">Flag Sprint Score: {score} / {deck.length * 100}</div>
          <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. HISTORY TIMELINE (Which Historic Event Happened Earlier?)
// ============================================================================
const EVENTS = [
  { event: 'Printing Press Invented by Gutenberg', year: 1440 },
  { event: 'First Modern Olympic Games (Athens)', year: 1896 },
  { event: 'Wright Brothers First Powered Flight', year: 1903 },
  { event: 'Discovery of Penicillin', year: 1928 },
  { event: 'Apollo 11 Moon Landing', year: 1969 },
  { event: 'World Wide Web Proposed at CERN', year: 1989 },
  { event: 'Completion of the Panama Canal', year: 1914 },
  { event: 'Opening of the Eiffel Tower', year: 1889 },
  { event: 'Magna Carta Signed', year: 1215 },
  { event: 'First Transatlantic Telegraph Cable', year: 1858 },
  { event: 'Launch of Sputnik 1', year: 1957 },
  { event: 'DNA Double Helix Structure Published', year: 1953 },
  { event: 'Telephone Patented by Alexander Graham Bell', year: 1876 },
  { event: 'Suez Canal Officially Opened', year: 1869 },
];

export const HistoryTimeline: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const makePair = () => {
    const a = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    let b = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    while (b.year === a.year) b = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    return [a, b] as const;
  };

  const [pair, setPair] = useState(makePair);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  const reset = () => {
    setPair(makePair()); setRound(1); setScore(0); setRevealed(false); setDone(false);
    soundFX.click();
  };

  const pick = (chosenIdx: 0 | 1) => {
    if (revealed || done) return;
    setRevealed(true);
    const earlierIdx = pair[0].year < pair[1].year ? 0 : 1;
    const ok = chosenIdx === earlierIdx;
    const ns = score + (ok ? 100 : 0);
    setScore(ns);
    if (ok) soundFX.success(); else soundFX.error();
    setTimeout(() => {
      if (round >= 10) {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'history-timeline', mode: '10-Duel Match', score: ns, unit: 'pts' });
      } else {
        setRound((r) => r + 1);
        setPair(makePair());
        setRevealed(false);
      }
    }, 1150);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Duel <strong className="text-white">{round}/10</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done ? (
        <div className="w-full space-y-3">
          <div className="text-center text-sm font-bold text-amber-300">Which milestone happened EARLIER in history?</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0, 1].map((i) => {
              const item = pair[i as 0 | 1];
              const isEarlier = item.year < pair[(1 - i) as 0 | 1].year;
              return (
                <button
                  key={item.event}
                  onClick={() => pick(i as 0 | 1)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between min-h-[130px] ${
                    revealed
                      ? isEarlier
                        ? 'bg-lime-400/20 border-lime-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                      : 'bg-slate-900 border-slate-700 hover:border-lime-400 text-white'
                  }`}
                >
                  <div className="font-extrabold text-base leading-snug">{item.event}</div>
                  <div className="text-xl font-black text-lime-400 mt-3">{revealed ? item.year : '????'}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">Timeline Score: {score} / 1000</div>
          <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. GENERAL KNOWLEDGE QUIZ
// ============================================================================
const GK_QUESTIONS = [
  { cat: 'Geography', q: 'Which is the longest river in South America?', a: 'Amazon River', opts: ['Amazon River', 'Paraná River', 'Orinoco River', 'São Francisco'] },
  { cat: 'Sports', q: 'How many players are on the field for one cricket team during play?', a: '11', opts: ['9', '10', '11', '12'] },
  { cat: 'Tech', q: 'What does HTTP stand for?', a: 'HyperText Transfer Protocol', opts: ['HyperText Transfer Protocol', 'High Transmission Text Process', 'Hybrid Terminal Transfer Path', 'Hyperlink Transport Protocol'] },
  { cat: 'Arts', q: 'Who painted "Starry Night"?', a: 'Vincent van Gogh', opts: ['Claude Monet', 'Pablo Picasso', 'Vincent van Gogh', 'Salvador Dalí'] },
  { cat: 'Nature', q: 'Which ocean is the deepest on Earth?', a: 'Pacific Ocean', opts: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Southern Ocean'] },
  { cat: 'Literature', q: 'Which playwright wrote "Hamlet" and "Macbeth"?', a: 'William Shakespeare', opts: ['Christopher Marlowe', 'Charles Dickens', 'William Shakespeare', 'Oscar Wilde'] },
  { cat: 'Music', q: 'How many keys are on a standard full-size piano?', a: '88', opts: ['72', '76', '88', '96'] },
  { cat: 'Space', q: 'Which planet is closest to the Sun?', a: 'Mercury', opts: ['Venus', 'Mercury', 'Mars', 'Earth'] },
  { cat: 'Food', q: 'Saffron spice is harvested from which flower?', a: 'Crocus', opts: ['Marigold', 'Crocus', 'Hibiscus', 'Lotus'] },
  { cat: 'World', q: 'Which currency is used in Japan?', a: 'Yen', opts: ['Won', 'Yuan', 'Yen', 'Ringgit'] },
  { cat: 'Sports', q: 'In tennis, what score is called "Deuce"?', a: '40–40', opts: ['15–15', '30–30', '40–40', '0–0'] },
  { cat: 'Science', q: 'How many bones are in the adult human body?', a: '206', opts: ['186', '206', '226', '254'] },
];

export const GeneralKnowledgeQuiz: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [deck, setDeck] = useState(() => [...GK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 10));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cur = deck[idx];
  const reset = () => {
    setDeck([...GK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 10));
    setIdx(0); setScore(0); setPicked(null); setDone(false);
    soundFX.click();
  };

  const select = (opt: string) => {
    if (picked || done) return;
    setPicked(opt);
    const ok = opt === cur.a;
    const ns = score + (ok ? 100 : 0);
    setScore(ns);
    if (ok) soundFX.success(); else soundFX.error();
    setTimeout(() => {
      if (idx + 1 >= deck.length) {
        setDone(true);
        soundFX.victory();
        recordGameResult({ gameId: 'general-knowledge-quiz', mode: 'Quick 10', score: ns, unit: 'pts' });
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 650);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full text-sm font-bold text-slate-300">
        <span>Question <strong className="text-white">{Math.min(idx + 1, deck.length)}/{deck.length}</strong></span>
        <span>Score: <strong className="text-lime-400">{score}</strong></span>
      </div>

      {!done && cur ? (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-400">{cur.cat}</div>
          <div className="text-lg font-extrabold text-white">{cur.q}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cur.opts.map((opt) => (
              <button
                key={opt}
                onClick={() => select(opt)}
                className={`py-3 px-4 rounded-xl text-sm font-bold border text-left transition-colors ${
                  picked && opt === cur.a
                    ? 'bg-lime-400 text-slate-950 border-lime-300'
                    : picked === opt
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full p-6 rounded-2xl bg-slate-900 border border-lime-400/40 text-center space-y-3">
          <div className="text-xl font-black text-lime-400">Trivia Score: {score} / {deck.length * 100}</div>
          <button onClick={reset} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Play New Round</button>
        </div>
      )}
    </div>
  );
};
