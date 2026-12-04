import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RotateCcw, Crown } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. CHECKERS (8x8 Forced Captures, Kings, Local 2P & AI)
// ============================================================================
type CheckerPiece = { player: 1 | 2; king: boolean } | null;
type CheckerMove = { fr: number; fc: number; tr: number; tc: number; capture?: [number, number] };

function initCheckersBoard(): CheckerPiece[][] {
  const b: CheckerPiece[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { player: 2, king: false };
        else if (r > 4) b[r][c] = { player: 1, king: false };
      }
    }
  }
  return b;
}

function getCheckerMoves(board: CheckerPiece[][], player: 1 | 2): CheckerMove[] {
  const jumps: CheckerMove[] = [];
  const slides: CheckerMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.player !== player) continue;
      const dirs = p.king ? [-1, 1] : player === 1 ? [-1] : [1];
      for (const dr of dirs) {
        for (const dc of [-1, 1]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            if (!board[nr][nc]) {
              slides.push({ fr: r, fc: c, tr: nr, tc: nc });
            } else if (board[nr][nc]!.player !== player) {
              const jr = r + dr * 2, jc = c + dc * 2;
              if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr][jc]) {
                jumps.push({ fr: r, fc: c, tr: jr, tc: jc, capture: [nr, nc] });
              }
            }
          }
        }
      }
    }
  }
  return jumps.length > 0 ? jumps : slides;
}

function applyCheckerMove(board: CheckerPiece[][], move: CheckerMove): CheckerPiece[][] {
  const next = board.map((r) => r.map((c) => (c ? { ...c } : null)));
  const piece = next[move.fr][move.fc]!;
  next[move.fr][move.fc] = null;
  if (move.capture) next[move.capture[0]][move.capture[1]] = null;
  if ((piece.player === 1 && move.tr === 0) || (piece.player === 2 && move.tr === 7)) {
    piece.king = true;
  }
  next[move.tr][move.tc] = piece;
  return next;
}

export const Checkers: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'vs AI (Casual)' | 'vs AI (Smart)' | '2 Players Local'>('vs AI (Smart)');
  const [board, setBoard] = useState<CheckerPiece[][]>(() => initCheckersBoard());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<1 | 2 | null>(null);

  const legalMoves = useMemo(() => getCheckerMoves(board, turn), [board, turn]);

  const reset = (m = mode) => {
    setMode(m);
    setBoard(initCheckersBoard());
    setTurn(1);
    setSelected(null);
    setWinner(null);
    soundFX.click();
  };

  const executeMove = useCallback((m: CheckerMove) => {
    const next = applyCheckerMove(board, m);
    const nextTurn: 1 | 2 = turn === 1 ? 2 : 1;
    setBoard(next);
    setSelected(null);
    if (m.capture) soundFX.success();
    else soundFX.pop();

    const oppMoves = getCheckerMoves(next, nextTurn);
    if (oppMoves.length === 0) {
      setWinner(turn);
      soundFX.victory();
      if (turn === 1 || mode === '2 Players Local') {
        recordGameResult({ gameId: 'checkers', mode, score: 1, unit: 'wins' });
      }
    } else {
      setTurn(nextTurn);
    }
  }, [board, turn, mode, recordGameResult]);

  useEffect(() => {
    if (winner || turn !== 2 || mode === '2 Players Local') return;
    const t = setTimeout(() => {
      const moves = getCheckerMoves(board, 2);
      if (moves.length === 0) { setWinner(1); return; }
      let pick = moves[Math.floor(Math.random() * moves.length)];
      if (mode === 'vs AI (Smart)') {
        const scored = moves.map((m) => ({
          m,
          s: (m.capture ? 20 : 0) + (m.tr === 7 ? 12 : 0) + (m.tc === 0 || m.tc === 7 ? 3 : 0) + Math.random() * 2,
        }));
        scored.sort((a, b) => b.s - a.s);
        pick = scored[0].m;
      }
      executeMove(pick);
    }, 360);
    return () => clearTimeout(t);
  }, [turn, winner, mode, board, executeMove]);

  const handleCell = (r: number, c: number) => {
    if (winner || (turn === 2 && mode !== '2 Players Local')) return;
    if (selected) {
      const mv = legalMoves.find((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
      if (mv) { executeMove(mv); return; }
    }
    if (legalMoves.some((m) => m.fr === r && m.fc === c)) {
      setSelected([r, c]);
      soundFX.tick();
    } else {
      setSelected(null);
    }
  };

  const destSet = new Set(
    selected ? legalMoves.filter((m) => m.fr === selected[0] && m.fc === selected[1]).map((m) => `${m.tr}-${m.tc}`) : []
  );

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {(['vs AI (Casual)', 'vs AI (Smart)', '2 Players Local'] as const).map((m) => (
          <button
            key={m}
            onClick={() => reset(m)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
              mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between w-full max-w-[360px] text-sm font-bold text-slate-300">
        <span>
          {winner ? `Winner: ${winner === 1 ? 'Lime (P1)' : mode === '2 Players Local' ? 'Coral (P2)' : 'AI'}` : `Turn: ${turn === 1 ? 'Lime (P1)' : mode === '2 Players Local' ? 'Coral (P2)' : 'AI'}`}
        </span>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Restart">
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-8 w-full max-w-[360px] aspect-square rounded-xl overflow-hidden border-2 border-slate-800">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isDest = destSet.has(`${r}-${c}`);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCell(r, c)}
                className={`flex items-center justify-center relative ${
                  dark ? 'bg-slate-900' : 'bg-slate-700/60'
                } ${isDest ? 'ring-2 ring-inset ring-lime-400 bg-lime-400/20' : ''}`}
              >
                {piece && (
                  <div
                    className={`w-[74%] h-[74%] rounded-full flex items-center justify-center shadow transition-transform ${
                      piece.player === 1 ? 'bg-lime-400 text-slate-950' : 'bg-rose-500 text-white'
                    } ${isSel ? 'scale-110 ring-2 ring-white' : ''}`}
                  >
                    {piece.king && <Crown className="w-3.5 h-3.5" />}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. SOLITAIRE (Klondike Draw 1 & Draw 3 with Auto-Move & Foundations)
// ============================================================================
type Suit = '♠' | '♥' | '♦' | '♣';
interface Card { id: string; suit: Suit; rank: number; faceUp: boolean; }

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const isRed = (s: Suit) => s === '♥' || s === '♦';
const rankLabel = (r: number) => (r === 1 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r));

function dealKlondike() {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) deck.push({ id: `${suit}${rank}`, suit, rank, faceUp: false });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const tableau: Card[][] = [];
  let idx = 0;
  for (let col = 0; col < 7; col++) {
    const pile: Card[] = [];
    for (let r = 0; r <= col; r++) {
      pile.push({ ...deck[idx++], faceUp: r === col });
    }
    tableau.push(pile);
  }
  const stock = deck.slice(idx);
  return { tableau, stock, waste: [] as Card[], foundations: [[], [], [], []] as Card[][] };
}

export const Solitaire: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [drawCount, setDrawCount] = useState<1 | 3>(1);
  const [state, setState] = useState(() => dealKlondike());
  const [sel, setSel] = useState<{ src: 'waste' | 'tab'; col?: number; idx?: number } | null>(null);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);

  const reset = (dc: 1 | 3 = drawCount) => {
    setDrawCount(dc);
    setState(dealKlondike());
    setSel(null);
    setScore(0);
    setWon(false);
    soundFX.click();
  };

  const drawFromStock = () => {
    setSel(null);
    setState((prev) => {
      if (prev.stock.length === 0) {
        if (prev.waste.length === 0) return prev;
        return { ...prev, stock: [...prev.waste].reverse().map((c) => ({ ...c, faceUp: false })), waste: [] };
      }
      const take = prev.stock.slice(0, drawCount).map((c) => ({ ...c, faceUp: true }));
      return { ...prev, stock: prev.stock.slice(drawCount), waste: [...prev.waste, ...take] };
    });
    soundFX.tick();
  };

  const checkWin = (foundations: Card[][], newScore: number) => {
    if (foundations.every((f) => f.length === 13)) {
      setWon(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'solitaire',
        mode: drawCount === 1 ? 'Draw 1 (Classic)' : 'Draw 3 (Challenge)',
        score: newScore + 200,
        unit: 'pts',
      });
    }
  };

  const tryFoundation = (fIdx: number) => {
    if (!sel) return;
    const card = sel.src === 'waste'
      ? state.waste[state.waste.length - 1]
      : state.tableau[sel.col!][state.tableau[sel.col!].length - 1];
    if (!card) return;
    if (sel.src === 'tab' && sel.idx !== state.tableau[sel.col!].length - 1) return;
    const pile = state.foundations[fIdx];
    const valid = pile.length === 0 ? card.rank === 1 : pile[pile.length - 1].suit === card.suit && pile[pile.length - 1].rank === card.rank - 1;
    if (!valid) { soundFX.error(); setSel(null); return; }

    const nextF = state.foundations.map((f, i) => (i === fIdx ? [...f, card] : f));
    const nextW = sel.src === 'waste' ? state.waste.slice(0, -1) : state.waste;
    const nextT = state.tableau.map((col, ci) => {
      if (sel.src === 'tab' && ci === sel.col) {
        const sliced = col.slice(0, -1);
        if (sliced.length > 0 && !sliced[sliced.length - 1].faceUp) {
          sliced[sliced.length - 1] = { ...sliced[sliced.length - 1], faceUp: true };
        }
        return sliced;
      }
      return col;
    });
    const newScore = score + 15;
    setState({ ...state, foundations: nextF, waste: nextW, tableau: nextT });
    setScore(newScore);
    setSel(null);
    soundFX.success();
    checkWin(nextF, newScore);
  };

  const clickTableau = (colIdx: number, cardIdx?: number) => {
    const col = state.tableau[colIdx];
    if (!sel) {
      if (cardIdx !== undefined && col[cardIdx]?.faceUp) {
        setSel({ src: 'tab', col: colIdx, idx: cardIdx });
        soundFX.tick();
      }
      return;
    }
    const moving: Card[] =
      sel.src === 'waste'
        ? [state.waste[state.waste.length - 1]]
        : state.tableau[sel.col!].slice(sel.idx!);
    if (!moving[0]) { setSel(null); return; }
    const lead = moving[0];
    const targetTop = col[col.length - 1];
    const valid = targetTop
      ? targetTop.faceUp && isRed(targetTop.suit) !== isRed(lead.suit) && targetTop.rank === lead.rank + 1
      : lead.rank === 13;

    if (!valid) {
      if (cardIdx !== undefined && col[cardIdx]?.faceUp) setSel({ src: 'tab', col: colIdx, idx: cardIdx });
      else setSel(null);
      return;
    }

    const nextW = sel.src === 'waste' ? state.waste.slice(0, -1) : state.waste;
    const nextT = state.tableau.map((c, ci) => {
      if (sel.src === 'tab' && ci === sel.col) {
        const rem = c.slice(0, sel.idx!);
        if (rem.length > 0 && !rem[rem.length - 1].faceUp) rem[rem.length - 1] = { ...rem[rem.length - 1], faceUp: true };
        return rem;
      }
      if (ci === colIdx) return [...c, ...moving];
      return c;
    });
    setState({ ...state, waste: nextW, tableau: nextT });
    setScore((s) => s + 5);
    setSel(null);
    soundFX.pop();
  };

  const wasteTop = state.waste[state.waste.length - 1];

  return (
    <div className="flex flex-col gap-3 w-full max-w-2xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {([1, 3] as const).map((d) => (
            <button
              key={d}
              onClick={() => reset(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                drawCount === d ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              Draw {d}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Score: <strong className="text-lime-400">{score}</strong></span>
          <button onClick={() => reset()} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5" /> New Deal
          </button>
        </div>
      </div>

      {/* Top row: Stock, Waste, 4 Foundations */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        <button
          onClick={drawFromStock}
          className="h-16 sm:h-20 rounded-lg border-2 border-slate-700 bg-slate-800 hover:border-lime-400 flex flex-col items-center justify-center text-xs font-bold text-slate-300"
        >
          <span>{state.stock.length > 0 ? 'DECK' : '↺'}</span>
          <span className="text-[10px] text-slate-500">{state.stock.length}</span>
        </button>

        <button
          onClick={() => wasteTop && setSel(sel?.src === 'waste' ? null : { src: 'waste' })}
          className={`h-16 sm:h-20 rounded-lg border-2 flex flex-col items-center justify-center font-extrabold ${
            wasteTop
              ? `bg-white ${isRed(wasteTop.suit) ? 'text-rose-600' : 'text-slate-950'} ${sel?.src === 'waste' ? 'border-lime-400 ring-2 ring-lime-400' : 'border-slate-300'}`
              : 'bg-slate-900/60 border-dashed border-slate-800'
          }`}
        >
          {wasteTop && <><span className="text-sm sm:text-base">{rankLabel(wasteTop.rank)}</span><span>{wasteTop.suit}</span></>}
        </button>

        <div />

        {state.foundations.map((f, fi) => {
          const top = f[f.length - 1];
          return (
            <button
              key={fi}
              onClick={() => tryFoundation(fi)}
              className={`h-16 sm:h-20 rounded-lg border-2 flex flex-col items-center justify-center font-extrabold ${
                top ? `bg-white ${isRed(top.suit) ? 'text-rose-600' : 'text-slate-950'} border-lime-400` : 'bg-slate-900/60 border-dashed border-slate-700 text-slate-500 text-xs'
              }`}
            >
              {top ? <><span className="text-sm sm:text-base">{rankLabel(top.rank)}</span><span>{top.suit}</span></> : 'A'}
            </button>
          );
        })}
      </div>

      {/* Tableau */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 min-h-[260px]">
        {state.tableau.map((col, ci) => (
          <div key={ci} className="relative flex flex-col" onClick={() => col.length === 0 && clickTableau(ci)}>
            {col.length === 0 ? (
              <div className="h-16 sm:h-20 rounded-lg border border-dashed border-slate-800 bg-slate-900/40 flex items-center justify-center text-xs text-slate-600">K</div>
            ) : (
              col.map((card, idx) => {
                const isSelected = sel?.src === 'tab' && sel.col === ci && idx >= (sel.idx ?? 99);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); clickTableau(ci, idx); }}
                    style={{ marginTop: idx === 0 ? 0 : card.faceUp ? -46 : -54 }}
                    className={`relative h-16 sm:h-20 w-full rounded-lg border text-left px-1.5 pt-1 font-extrabold transition-all ${
                      card.faceUp
                        ? `bg-white ${isRed(card.suit) ? 'text-rose-600' : 'text-slate-950'} ${isSelected ? 'border-lime-400 ring-2 ring-lime-400 z-20' : 'border-slate-300'}`
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  >
                    {card.faceUp && (
                      <div className="text-xs sm:text-sm leading-none flex justify-between">
                        <span>{rankLabel(card.rank)}</span>
                        <span>{card.suit}</span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>

      {won && (
        <div className="p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">Solitaire Victory! Score: {score + 200}</div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">Deal Again</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. BLACKJACK 21 (Free Virtual Chips No Real Money)
// ============================================================================
function drawRandomCard(): { suit: Suit; rank: number } {
  return { suit: SUITS[Math.floor(Math.random() * 4)], rank: 1 + Math.floor(Math.random() * 13) };
}

function handTotal(cards: { rank: number }[]): number {
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 1) { sum += 11; aces++; }
    else if (c.rank >= 10) sum += 10;
    else sum += c.rank;
  }
  while (sum > 21 && aces > 0) { sum -= 10; aces--; }
  return sum;
}

export const Blackjack: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [chips, setChips] = useState(500);
  const [bet, setBet] = useState(25);
  const [player, setPlayer] = useState<{ suit: Suit; rank: number }[]>([]);
  const [dealer, setDealer] = useState<{ suit: Suit; rank: number }[]>([]);
  const [phase, setPhase] = useState<'bet' | 'play' | 'done'>('bet');
  const [message, setMessage] = useState('Place a virtual chip wager and deal.');

  const finishRound = (pCards: { suit: Suit; rank: number }[], dCards: { suit: Suit; rank: number }[], wager: number, startChips: number) => {
    const pVal = handTotal(pCards);
    const d = [...dCards];
    if (pVal <= 21) {
      while (handTotal(d) < 17) d.push(drawRandomCard());
    }
    const dVal = handTotal(d);
    let nextChips = startChips;
    let msg = '';
    if (pVal > 21) { msg = `Bust (${pVal}) Dealer wins.`; soundFX.error(); }
    else if (dVal > 21 || pVal > dVal) {
      const bj = pVal === 21 && pCards.length === 2;
      nextChips += bj ? Math.round(wager * 2.5) : wager * 2;
      msg = bj ? 'Blackjack 21! Paid 3:2.' : `You win (${pVal} vs ${dVal})!`;
      soundFX.victory();
    } else if (pVal === dVal) {
      nextChips += wager;
      msg = `Push (${pVal}) Wager returned.`;
      soundFX.tick();
    } else {
      msg = `Dealer wins (${dVal} vs ${pVal}).`;
      soundFX.error();
    }
    setDealer(d);
    setChips(nextChips);
    setMessage(msg);
    setPhase('done');
    recordGameResult({ gameId: 'blackjack', mode: 'Standard Table', score: nextChips, unit: 'chips' });
  };

  const deal = () => {
    const actualBet = Math.min(bet, chips);
    if (actualBet <= 0) { setChips(500); return; }
    const rem = chips - actualBet;
    const p = [drawRandomCard(), drawRandomCard()];
    const d = [drawRandomCard(), drawRandomCard()];
    setChips(rem);
    setBet(actualBet);
    setPlayer(p);
    setDealer(d);
    soundFX.pop();
    if (handTotal(p) === 21) {
      finishRound(p, d, actualBet, rem);
    } else {
      setPhase('play');
      setMessage('Hit, Stand, or Double Down.');
    }
  };

  const hit = () => {
    const p = [...player, drawRandomCard()];
    setPlayer(p);
    soundFX.pop();
    if (handTotal(p) >= 21) finishRound(p, dealer, bet, chips);
  };

  const doubleDown = () => {
    if (chips < bet) return;
    const rem = chips - bet;
    const doubled = bet * 2;
    const p = [...player, drawRandomCard()];
    setBet(doubled);
    setPlayer(p);
    finishRound(p, dealer, doubled, rem);
  };

  const renderCard = (c: { suit: Suit; rank: number }, hidden = false, idx = 0) => (
    <div
      key={idx}
      className={`w-14 h-20 rounded-xl border-2 flex flex-col items-center justify-center font-extrabold text-lg shadow ${
        hidden
          ? 'bg-slate-800 border-slate-600 text-slate-500'
          : `bg-white border-slate-300 ${isRed(c.suit) ? 'text-rose-600' : 'text-slate-950'}`
      }`}
    >
      {hidden ? '?' : <><span>{rankLabel(c.rank)}</span><span className="text-base">{c.suit}</span></>}
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm font-bold">
        <span className="text-slate-300">Virtual Chips: <strong className="text-lime-400 text-base">{chips}</strong></span>
        <span className="text-slate-400">Wager: <strong className="text-amber-400">{bet}</strong></span>
      </div>

      <div className="w-full p-5 rounded-2xl bg-[#0B291E] border border-emerald-800 flex flex-col items-center gap-5">
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-200/80 mb-2">
            Dealer {phase === 'done' ? `(${handTotal(dealer)})` : ''}
          </div>
          <div className="flex gap-2 justify-center min-h-[80px]">
            {dealer.map((c, i) => renderCard(c, phase === 'play' && i === 1, i))}
          </div>
        </div>

        <div className="text-sm font-bold text-lime-300 text-center">{message}</div>

        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-200/80 mb-2">
            Your Hand {player.length ? `(${handTotal(player)})` : ''}
          </div>
          <div className="flex gap-2 justify-center min-h-[80px]">
            {player.map((c, i) => renderCard(c, false, i))}
          </div>
        </div>
      </div>

      {phase === 'play' ? (
        <div className="flex gap-2">
          <button onClick={hit} className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">Hit</button>
          <button onClick={() => finishRound(player, dealer, bet, chips)} className="px-5 py-2.5 rounded-xl bg-sky-400 text-slate-950 font-extrabold text-sm">Stand</button>
          <button onClick={doubleDown} disabled={chips < bet || player.length > 2} className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm disabled:opacity-40">Double</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[10, 25, 50, 100].map((v) => (
            <button
              key={v}
              onClick={() => setBet(v)}
              className={`px-3 py-2 rounded-lg text-xs font-bold border ${bet === v ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-slate-700'}`}
            >
              {v}
            </button>
          ))}
          <button onClick={deal} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
            {chips <= 0 ? 'Refill 500 Chips' : 'Deal Hand'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. REVERSI (8x8 Classic Disc-Flipping Board vs AI / 2P)
// ============================================================================
const DIRS8 = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

function initReversi(): (0 | 1 | 2)[][] {
  const b: (0 | 1 | 2)[][] = Array.from({ length: 8 }, () => Array(8).fill(0));
  b[3][3] = 2; b[4][4] = 2;
  b[3][4] = 1; b[4][3] = 1;
  return b;
}

function getReversiFlips(b: (0 | 1 | 2)[][], r: number, c: number, player: 1 | 2): [number, number][] {
  if (b[r][c] !== 0) return [];
  const opp: 1 | 2 = player === 1 ? 2 : 1;
  const all: [number, number][] = [];
  for (const [dr, dc] of DIRS8) {
    const line: [number, number][] = [];
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === opp) {
      line.push([nr, nc]);
      nr += dr; nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === player) {
      all.push(...line);
    }
  }
  return all;
}

function validReversiMoves(b: (0 | 1 | 2)[][], player: 1 | 2): [number, number][] {
  const list: [number, number][] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (getReversiFlips(b, r, c, player).length > 0) list.push([r, c]);
    }
  }
  return list;
}

export const Reversi: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'vs AI (Normal)' | 'vs AI (Tactical)' | '2 Players Local'>('vs AI (Tactical)');
  const [board, setBoard] = useState<(0 | 1 | 2)[][]>(() => initReversi());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [over, setOver] = useState(false);

  const valid = useMemo(() => new Set(validReversiMoves(board, turn).map(([r, c]) => `${r}-${c}`)), [board, turn]);
  const counts = useMemo(() => {
    let p1 = 0, p2 = 0;
    board.forEach((row) => row.forEach((v) => { if (v === 1) p1++; else if (v === 2) p2++; }));
    return { p1, p2 };
  }, [board]);

  const reset = (m = mode) => {
    setMode(m);
    setBoard(initReversi());
    setTurn(1);
    setOver(false);
    soundFX.click();
  };

  const place = useCallback((r: number, c: number) => {
    if (over) return;
    const flips = getReversiFlips(board, r, c, turn);
    if (flips.length === 0) return;
    const next = board.map((row) => [...row]);
    next[r][c] = turn;
    flips.forEach(([fr, fc]) => { next[fr][fc] = turn; });
    soundFX.pop();
    const opp: 1 | 2 = turn === 1 ? 2 : 1;
    const oppMoves = validReversiMoves(next, opp);
    const myMoves = validReversiMoves(next, turn);
    setBoard(next);
    if (oppMoves.length > 0) {
      setTurn(opp);
    } else if (myMoves.length === 0) {
      setOver(true);
      const p1Final = next.flat().filter((v) => v === 1).length;
      soundFX.victory();
      recordGameResult({ gameId: 'reversi', mode, score: p1Final, unit: 'discs' });
    }
  }, [board, turn, over, mode, recordGameResult]);

  useEffect(() => {
    if (over || turn !== 2 || mode === '2 Players Local') return;
    const t = setTimeout(() => {
      const moves = validReversiMoves(board, 2);
      if (moves.length === 0) return;
      let pick = moves[Math.floor(Math.random() * moves.length)];
      if (mode === 'vs AI (Tactical)') {
        const scored = moves.map(([r, c]) => {
          const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);
          const isEdge = r === 0 || r === 7 || c === 0 || c === 7;
          return { m: [r, c] as [number, number], s: (isCorner ? 100 : isEdge ? 10 : 0) + getReversiFlips(board, r, c, 2).length };
        });
        scored.sort((a, b) => b.s - a.s);
        pick = scored[0].m;
      }
      place(pick[0], pick[1]);
    }, 340);
    return () => clearTimeout(t);
  }, [turn, over, mode, board, place]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap justify-center gap-1.5">
        {(['vs AI (Normal)', 'vs AI (Tactical)', '2 Players Local'] as const).map((m) => (
          <button
            key={m}
            onClick={() => reset(m)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
              mode === m ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between w-full max-w-[350px] text-sm font-bold">
        <span className="text-lime-400">Lime: {counts.p1}</span>
        <span className="text-slate-300">{over ? (counts.p1 >= counts.p2 ? 'Lime Wins!' : 'Sky Wins!') : `Turn: ${turn === 1 ? 'Lime' : 'Sky'}`}</span>
        <span className="text-sky-400">Sky: {counts.p2}</span>
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-8 gap-0.5 p-1.5 rounded-xl bg-emerald-950 border border-emerald-800 w-full max-w-[350px] aspect-square">
        {board.map((row, r) =>
          row.map((val, c) => {
            const isValid = valid.has(`${r}-${c}`) && (mode === '2 Players Local' || turn === 1);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => (mode === '2 Players Local' || turn === 1) && place(r, c)}
                className="bg-emerald-900/80 rounded-sm flex items-center justify-center hover:bg-emerald-800/80"
              >
                {val !== 0 ? (
                  <div className={`w-[78%] h-[78%] rounded-full shadow transition-all ${val === 1 ? 'bg-lime-400' : 'bg-sky-400'}`} />
                ) : isValid ? (
                  <div className="w-2.5 h-2.5 rounded-full bg-lime-300/50" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. GOMOKU (13x13 Five-in-a-Row Strategy Board)
// ============================================================================
function checkFive(b: number[][], r: number, c: number, p: number): boolean {
  const n = b.length;
  for (const [dr, dc] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let count = 1;
    for (const sign of [-1, 1]) {
      let nr = r + dr * sign, nc = c + dc * sign;
      while (nr >= 0 && nr < n && nc >= 0 && nc < n && b[nr][nc] === p) {
        count++;
        nr += dr * sign; nc += dc * sign;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

export const Gomoku: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const N = 13;
  const [mode, setMode] = useState<'vs AI (Tactical)' | '2 Players Local'>('vs AI (Tactical)');
  const [board, setBoard] = useState<number[][]>(() => Array.from({ length: N }, () => Array(N).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<number>(0);

  const reset = (m = mode) => {
    setMode(m);
    setBoard(Array.from({ length: N }, () => Array(N).fill(0)));
    setTurn(1);
    setWinner(0);
    soundFX.click();
  };

  const playAt = useCallback((r: number, c: number, p: 1 | 2, curBoard: number[][]) => {
    const next = curBoard.map((row) => [...row]);
    next[r][c] = p;
    setBoard(next);
    soundFX.pop();
    if (checkFive(next, r, c, p)) {
      setWinner(p);
      soundFX.victory();
      if (p === 1 || mode === '2 Players Local') {
        recordGameResult({ gameId: 'gomoku', mode, score: 1, unit: 'wins' });
      }
      return;
    }
    setTurn(p === 1 ? 2 : 1);
  }, [mode, recordGameResult]);

  useEffect(() => {
    if (winner || turn !== 2 || mode !== 'vs AI (Tactical)') return;
    const t = setTimeout(() => {
      // Tactical heuristic: score empty cells near stones for offense & blocking
      let best: [number, number] = [6, 6];
      let bestScore = -1;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] !== 0) continue;
          let sc = 0;
          for (const [dr, dc] of [[1,0],[0,1],[1,1],[1,-1]]) {
            for (const target of [2, 1]) {
              let streak = 0;
              for (const sign of [-1, 1]) {
                let nr = r + dr * sign, nc = c + dc * sign;
                while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] === target) {
                  streak++; nr += dr * sign; nc += dc * sign;
                }
              }
              if (streak >= 4) sc += target === 2 ? 10000 : 5000;
              else if (streak === 3) sc += target === 2 ? 400 : 320;
              else if (streak === 2) sc += target === 2 ? 40 : 30;
              else if (streak === 1) sc += 5;
            }
          }
          sc -= (Math.abs(r - 6) + Math.abs(c - 6)) * 0.1;
          if (sc > bestScore) { bestScore = sc; best = [r, c]; }
        }
      }
      playAt(best[0], best[1], 2, board);
    }, 280);
    return () => clearTimeout(t);
  }, [turn, winner, mode, board, playAt]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['vs AI (Tactical)', '2 Players Local'] as const).map((m) => (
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
        <button onClick={() => reset()} className="p-1.5 rounded-lg bg-slate-800 text-white" aria-label="Reset"><RotateCcw className="w-4 h-4" /></button>
      </div>

      <div className="text-sm font-bold text-slate-300">
        {winner ? `Five in a Row! ${winner === 1 ? 'Lime (P1)' : mode === '2 Players Local' ? 'Amber (P2)' : 'AI'} Wins!` : `Turn: ${turn === 1 ? 'Lime (P1)' : mode === '2 Players Local' ? 'Amber (P2)' : 'AI'}`}
      </div>

      <div
        className="grid gap-0.5 p-2 rounded-xl bg-slate-900 border border-slate-800 w-full max-w-[390px] aspect-square"
        style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((val, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => !winner && val === 0 && (mode === '2 Players Local' || turn === 1) && playAt(r, c, turn, board)}
              className="bg-slate-800/80 hover:bg-slate-700 rounded-[2px] flex items-center justify-center"
            >
              {val !== 0 && (
                <div className={`w-[80%] h-[80%] rounded-full ${val === 1 ? 'bg-lime-400' : 'bg-amber-400'}`} />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. HIGH-LOW CARDS (Fast Card Prediction Streak)
// ============================================================================
export const HighLowCards: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<'Standard Deck' | 'Endless Deck'>('Standard Deck');
  const [current, setCurrent] = useState(() => drawRandomCard());
  const [streak, setStreak] = useState(0);
  const [bestRun, setBestRun] = useState(0);
  const [feedback, setFeedback] = useState('Will the next card be Higher or Lower?');
  const [over, setOver] = useState(false);

  const reset = (m = mode) => {
    setMode(m);
    setCurrent(drawRandomCard());
    setStreak(0);
    setFeedback('Will the next card be Higher or Lower?');
    setOver(false);
    soundFX.click();
  };

  const guess = (dir: 'high' | 'low') => {
    if (over) return;
    const next = drawRandomCard();
    const ok = dir === 'high' ? next.rank >= current.rank : next.rank <= current.rank;
    setCurrent(next);
    if (ok) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestRun((b) => Math.max(b, nextStreak));
      setFeedback(`Correct! ${rankLabel(next.rank)}${next.suit} Streak: ${nextStreak}`);
      soundFX.success();
    } else {
      setOver(true);
      setFeedback(`Missed! Drew ${rankLabel(next.rank)}${next.suit}. Final streak: ${streak}`);
      soundFX.error();
      recordGameResult({ gameId: 'high-low-cards', mode, score: streak, unit: 'streak' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {(['Standard Deck', 'Endless Deck'] as const).map((m) => (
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
        <div className="text-sm font-bold text-slate-300">
          Streak: <strong className="text-lime-400">{streak}</strong> <span className="text-xs text-slate-500">(Session Best {bestRun})</span>
        </div>
      </div>

      <div className={`w-36 h-52 rounded-2xl bg-white border-4 border-slate-200 shadow-2xl flex flex-col items-center justify-center font-black ${isRed(current.suit) ? 'text-rose-600' : 'text-slate-950'}`}>
        <span className="text-5xl">{rankLabel(current.rank)}</span>
        <span className="text-4xl mt-1">{current.suit}</span>
      </div>

      <div className="text-sm font-bold text-slate-200 text-center">{feedback}</div>

      {!over ? (
        <div className="flex gap-3 w-full max-w-xs">
          <button onClick={() => guess('high')} className="flex-1 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm hover:bg-lime-300">
            ▲ Higher / Equal
          </button>
          <button onClick={() => guess('low')} className="flex-1 py-3 rounded-xl bg-sky-400 text-slate-950 font-extrabold text-sm hover:bg-sky-300">
            ▼ Lower / Equal
          </button>
        </div>
      ) : (
        <button onClick={() => reset()} className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm">
          Play New Streak
        </button>
      )}
    </div>
  );
};
