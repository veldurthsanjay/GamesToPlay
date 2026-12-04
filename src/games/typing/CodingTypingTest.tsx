import React, { useCallback, useMemo, useRef, useState } from 'react';
import { CODE_SNIPPETS, CodeSnippet } from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const LANGUAGES: CodeSnippet['language'][] = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C#',
  'HTML',
  'CSS',
  'SQL',
];

export const CodingTypingTest: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [language, setLanguage] = useState<CodeSnippet['language']>('JavaScript');
  const [snippetIndex, setSnippetIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [errors, setErrors] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const langSnippets = useMemo(
    () => CODE_SNIPPETS.filter((s) => s.language === language),
    [language]
  );
  const snippet = langSnippets[snippetIndex % langSnippets.length] || CODE_SNIPPETS[0];
  const code = snippet.code;
  const best = getBestScore('coding-typing-test', language);

  const reset = useCallback(
    (nextLang = language, nextIdx = snippetIndex) => {
      setLanguage(nextLang);
      setSnippetIndex(nextIdx);
      setTyped('');
      setStartedAt(null);
      setFinishedAt(null);
      setErrors(0);
      setTimeout(() => textareaRef.current?.focus(), 20);
    },
    [language, snippetIndex]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (finishedAt) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      // Insert 2 spaces
      const next = typed + '  ';
      updateTyped(next);
    }
  };

  const updateTyped = (rawNext: string) => {
    if (finishedAt) return;
    let next = rawNext;

    if (!startedAt && next.length > 0) {
      setStartedAt(performance.now());
    }

    // Auto-fill leading spaces after Enter so players focus on real syntax
    if (next.length > typed.length && next.endsWith('\n')) {
      let cursor = next.length;
      while (cursor < code.length && code[cursor] === ' ') {
        next += ' ';
        cursor++;
      }
    }

    if (next.length > typed.length) {
      const idx = next.length - 1;
      if (code[idx] !== next[idx]) {
        setErrors((er) => er + 1);
      } else {
        soundFX.tick();
      }
    }

    setTyped(next);

    if (next.length >= code.length) {
      const end = performance.now();
      setFinishedAt(end);
      soundFX.victory();
      const elapsedMin = Math.max((end - (startedAt ?? end - 1000)) / 60000, 1 / 60);
      let correctCount = 0;
      for (let i = 0; i < code.length; i++) {
        if (next[i] === code[i]) correctCount++;
      }
      const wpm = Math.round(correctCount / 5 / elapsedMin);
      const acc = Math.max(0, Math.round(((code.length - errors) / code.length) * 100));
      recordGameResult({
        gameId: 'coding-typing-test',
        mode: language,
        score: wpm,
        unit: 'WPM',
        accuracy: acc,
        durationSec: Math.round(elapsedMin * 60),
      });
    }
  };

  const elapsedSec = startedAt ? ((finishedAt ?? performance.now()) - startedAt) / 1000 : 0;
  let matchingChars = 0;
  for (let i = 0; i < Math.min(typed.length, code.length); i++) {
    if (typed[i] === code[i]) matchingChars++;
  }
  const wpm = elapsedSec > 0.5 ? Math.round(matchingChars / 5 / (elapsedSec / 60)) : 0;
  const progress = Math.min(100, Math.round((typed.length / code.length) * 100));

  return (
    <div className="space-y-5">
      {/* Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => reset(lang, 0)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                language === lang
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>{snippet.title}</span>
          {langSnippets.length > 1 && (
            <button
              type="button"
              onClick={() => reset(language, snippetIndex + 1)}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Next Snippet
            </button>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Coding WPM</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{wpm}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Progress</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{progress}%</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Typos</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{errors}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Best ({language})</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score} WPM` : ''}
          </p>
        </div>
      </div>

      {/* Interactive Syntax Display */}
      <div
        onClick={() => textareaRef.current?.focus()}
        className="relative cursor-text overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[#0B1120] p-5 font-mono text-sm leading-7 text-slate-400 sm:text-base"
      >
        <pre className="whitespace-pre-wrap break-words">
          {code.split('').map((ch, idx) => {
            const isCursor = idx === typed.length && !finishedAt;
            let cls = 'text-slate-500';
            if (idx < typed.length) {
              cls =
                typed[idx] === ch
                  ? 'text-[#A3E635]'
                  : 'bg-red-500/25 text-red-400 rounded-xs';
            }
            return (
              <span
                key={idx}
                className={`${cls} ${isCursor ? 'border-l-2 border-[#A3E635] bg-[#A3E635]/10 text-white' : ''}`}
              >
                {ch === '\n' ? '↵\n' : ch}
              </span>
            );
          })}
        </pre>

        <textarea
          ref={textareaRef}
          value={typed}
          onChange={(e) => updateTyped(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label={`Type the ${language} code snippet`}
          className="sr-only"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Click the code window and start typing. Pressing Enter automatically aligns indentation on the next line.
        </p>
        {finishedAt && (
          <button
            type="button"
            onClick={() => reset(language, snippetIndex + 1)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
          >
            Play Next
          </button>
        )}
      </div>
    </div>
  );
};

export default CodingTypingTest;
