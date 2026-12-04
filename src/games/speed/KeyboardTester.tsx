import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { soundFX } from '../../lib/audio/sound';

interface KeyDef {
  code: string;
  label: string;
  width?: string;
}

const KEY_ROWS: KeyDef[][] = [
  [
    { code: 'Escape', label: 'Esc' },
    { code: 'F1', label: 'F1' },
    { code: 'F2', label: 'F2' },
    { code: 'F3', label: 'F3' },
    { code: 'F4', label: 'F4' },
    { code: 'F5', label: 'F5' },
    { code: 'F6', label: 'F6' },
    { code: 'F7', label: 'F7' },
    { code: 'F8', label: 'F8' },
    { code: 'F9', label: 'F9' },
    { code: 'F10', label: 'F10' },
    { code: 'F11', label: 'F11' },
    { code: 'F12', label: 'F12' },
  ],
  [
    { code: 'Backquote', label: '`' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
    { code: 'Minus', label: '-' },
    { code: 'Equal', label: '=' },
    { code: 'Backspace', label: 'Back', width: 'flex-[2]' },
  ],
  [
    { code: 'Tab', label: 'Tab', width: 'flex-[1.5]' },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
    { code: 'BracketLeft', label: '[' },
    { code: 'BracketRight', label: ']' },
    { code: 'Backslash', label: '\\', width: 'flex-[1.5]' },
  ],
  [
    { code: 'CapsLock', label: 'Caps', width: 'flex-[1.8]' },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F' },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J' },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
    { code: 'Semicolon', label: ';' },
    { code: 'Quote', label: "'" },
    { code: 'Enter', label: 'Enter', width: 'flex-[2.2]' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 'flex-[2.2]' },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
    { code: 'Comma', label: ',' },
    { code: 'Period', label: '.' },
    { code: 'Slash', label: '/' },
    { code: 'ShiftRight', label: 'Shift', width: 'flex-[2.2]' },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', width: 'flex-[1.3]' },
    { code: 'MetaLeft', label: 'Meta', width: 'flex-[1.3]' },
    { code: 'AltLeft', label: 'Alt', width: 'flex-[1.3]' },
    { code: 'Space', label: 'Space', width: 'flex-[6]' },
    { code: 'AltRight', label: 'Alt', width: 'flex-[1.3]' },
    { code: 'ArrowLeft', label: '←' },
    { code: 'ArrowUp', label: '↑' },
    { code: 'ArrowDown', label: '↓' },
    { code: 'ArrowRight', label: '→' },
  ],
];

interface KeyEventInfo {
  key: string;
  code: string;
  modifiers: string[];
}

export const KeyboardTester: React.FC = () => {
  const [activeKeys, setActiveKeys] = useState<Set<string>>(() => new Set());
  const [testedKeys, setTestedKeys] = useState<Set<string>>(() => new Set());
  const [peakRollover, setPeakRollover] = useState(0);
  const [lastEvent, setLastEvent] = useState<KeyEventInfo | null>(null);
  const [recentLog, setRecentLog] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) soundFX.tick();

      const mods: string[] = [];
      if (e.shiftKey) mods.push('Shift');
      if (e.ctrlKey) mods.push('Ctrl');
      if (e.altKey) mods.push('Alt');
      if (e.metaKey) mods.push('Meta');

      setLastEvent({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, modifiers: mods });
      setRecentLog((prev) => [e.code, ...prev].slice(0, 14));

      setActiveKeys((prev) => {
        const next = new Set(prev);
        next.add(e.code);
        setPeakRollover((p) => Math.max(p, next.size));
        return next;
      });

      setTestedKeys((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setActiveKeys((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const onBlur = () => setActiveKeys(new Set());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const reset = () => {
    setActiveKeys(new Set());
    setTestedKeys(new Set());
    setPeakRollover(0);
    setLastEvent(null);
    setRecentLog([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-[var(--text-muted)]">Keys Verified</span>
            <p className="font-mono text-lg font-bold tabular-nums text-[var(--accent)]">{testedKeys.size}</p>
          </div>
          <div>
            <span className="text-xs text-[var(--text-muted)]">Held Now</span>
            <p className="font-mono text-lg font-bold tabular-nums">{activeKeys.size}</p>
          </div>
          <div>
            <span className="text-xs text-[var(--text-muted)]">Peak Rollover</span>
            <p className="font-mono text-lg font-bold tabular-nums">{peakRollover} keys</p>
          </div>
          <div>
            <span className="text-xs text-[var(--text-muted)]">Last Event</span>
            <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
              {lastEvent
                ? `${lastEvent.key} (${lastEvent.code})${lastEvent.modifiers.length ? ` · ${lastEvent.modifiers.join('+')}` : ''}`
                : 'Press any key'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All
        </button>
      </div>

      {/* Visual ANSI Keyboard */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
        <div className="min-w-[680px] space-y-2">
          {KEY_ROWS.map((row, ri) => (
            <div key={ri} className="flex gap-1.5">
              {row.map((k) => {
                const isActive = activeKeys.has(k.code);
                const isTested = testedKeys.has(k.code);
                return (
                  <div
                    key={k.code}
                    className={`flex h-11 flex-1 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors select-none ${
                      k.width || ''
                    } ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : isTested
                        ? 'border-[var(--status-success)]/70 bg-[var(--status-success)]/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {k.label}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Key Log */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <span className="font-medium text-[var(--text-secondary)]">Recent codes:</span>
        {recentLog.length === 0 ? (
          <span>None yet press keys on your keyboard.</span>
        ) : (
          recentLog.map((code, i) => (
            <span key={`${code}-${i}`} className="font-mono text-[var(--text-secondary)]">
              {code}
              {i < recentLog.length - 1 ? ' · ' : ''}
            </span>
          ))
        )}
      </div>
    </div>
  );
};

export default KeyboardTester;
