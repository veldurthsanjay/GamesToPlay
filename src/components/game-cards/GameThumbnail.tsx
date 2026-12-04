import React from 'react';

interface GameThumbnailProps {
  gameId: string;
  name: string;
  className?: string;
}

/**
 * Distinct, game-specific 4:3 SVG cover artwork for all 24 published games.
 * Vibrant tactile board/key/tile compositions tailored per game with zero external network overhead.
 */
export const GameThumbnail: React.FC<GameThumbnailProps> = ({ gameId, name, className }) => {
  const renderScene = () => {
    switch (gameId) {
      case 'typing-speed-test':
        return (
          <>
            <rect width="320" height="240" fill="#101B2E" />
            <circle cx="270" cy="40" r="95" fill="#A3E635" opacity="0.12" />
            <rect x="26" y="34" width="268" height="114" rx="14" fill="#18263D" stroke="#2D4263" strokeWidth="2.5" />
            <rect x="46" y="58" width="96" height="14" rx="5" fill="#A3E635" />
            <rect x="150" y="58" width="70" height="14" rx="5" fill="#E2E8F0" />
            <rect x="228" y="58" width="46" height="14" rx="5" fill="#475569" />
            <rect x="46" y="86" width="122" height="14" rx="5" fill="#E2E8F0" />
            <rect x="174" y="81" width="4" height="24" rx="2" fill="#A3E635" />
            <rect x="186" y="86" width="88" height="14" rx="5" fill="#475569" />
            <path d="M46 130 L96 116 L146 122 L198 106 L274 96" stroke="#A3E635" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* Bottom keycap row */}
            {['W', 'P', 'M'].map((k, i) => (
              <g key={k} transform={`translate(${64 + i * 68}, 166)`}>
                <rect width="56" height="44" rx="10" fill={i === 0 ? '#A3E635' : '#1E2D45'} stroke={i === 0 ? '#BEF264' : '#3B5278'} strokeWidth="2" />
                <text x="28" y="29" textAnchor="middle" fill={i === 0 ? '#0D1321' : '#F8FAFC'} fontSize="20" fontFamily="monospace" fontWeight="800">{k}</text>
              </g>
            ))}
          </>
        );

      case 'number-typing-test':
        return (
          <>
            <rect width="320" height="240" fill="#111C2D" />
            <circle cx="54" cy="200" r="90" fill="#38BDF8" opacity="0.12" />
            <rect x="64" y="22" width="192" height="196" rx="16" fill="#18263D" stroke="#2D4263" strokeWidth="2.5" />
            {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n, idx) => {
              const r = Math.floor(idx / 3);
              const c = idx % 3;
              const hi = n === 5;
              const hi2 = n === 9;
              return (
                <g key={n} transform={`translate(${82 + c * 54}, ${38 + r * 46})`}>
                  <rect width="46" height="38" rx="8" fill={hi ? '#A3E635' : hi2 ? '#38BDF8' : '#243550'} />
                  <text x="23" y="26" textAnchor="middle" fill={hi || hi2 ? '#0D1321' : '#F8FAFC'} fontSize="18" fontFamily="monospace" fontWeight="800">{n}</text>
                </g>
              );
            })}
            <rect x="82" y="176" width="100" height="30" rx="8" fill="#243550" />
            <text x="132" y="197" textAnchor="middle" fill="#E2E8F0" fontSize="16" fontFamily="monospace" fontWeight="800">0</text>
            <rect x="190" y="176" width="46" height="30" rx="8" fill="#A3E635" />
            <text x="213" y="197" textAnchor="middle" fill="#0D1321" fontSize="18" fontFamily="monospace" fontWeight="800">.</text>
          </>
        );

      case 'coding-typing-test':
        return (
          <>
            <rect width="320" height="240" fill="#0E1729" />
            <circle cx="280" cy="210" r="95" fill="#38BDF8" opacity="0.14" />
            <rect x="26" y="30" width="268" height="180" rx="14" fill="#152238" stroke="#2C4163" strokeWidth="2.5" />
            <circle cx="48" cy="52" r="5" fill="#F87171" />
            <circle cx="66" cy="52" r="5" fill="#FBBF24" />
            <circle cx="84" cy="52" r="5" fill="#A3E635" />
            <line x1="26" y1="68" x2="294" y2="68" stroke="#243654" strokeWidth="2" />
            <text x="46" y="102" fill="#A3E635" fontSize="17" fontFamily="monospace" fontWeight="700">const</text>
            <text x="106" y="102" fill="#F8FAFC" fontSize="17" fontFamily="monospace" fontWeight="600">run = () =&gt;</text>
            <text x="64" y="132" fill="#38BDF8" fontSize="17" fontFamily="monospace" fontWeight="700">&quot;100 wpm&quot;</text>
            <text x="166" y="132" fill="#F8FAFC" fontSize="17" fontFamily="monospace">;</text>
            <text x="46" y="162" fill="#94A3B8" fontSize="17" fontFamily="monospace">&lt;/code&gt;</text>
            <rect x="46" y="180" width="228" height="10" rx="5" fill="#23344F" />
            <rect x="46" y="180" width="156" height="10" rx="5" fill="#A3E635" />
          </>
        );

      case 'click-speed-test':
        return (
          <>
            <rect width="320" height="240" fill="#121E2E" />
            <circle cx="160" cy="116" r="88" fill="#A3E635" opacity="0.09" />
            <circle cx="160" cy="116" r="64" fill="none" stroke="#A3E635" strokeWidth="3" opacity="0.35" />
            <circle cx="160" cy="116" r="42" fill="#1B2C45" stroke="#A3E635" strokeWidth="4" />
            <path d="M150 96 L150 144 L163 132 L175 150 L184 145 L172 127 L188 125 Z" fill="#F8FAFC" stroke="#0D1321" strokeWidth="2" strokeLinejoin="round" />
            <rect x="96" y="192" width="128" height="26" rx="8" fill="#1B2C45" stroke="#334E73" strokeWidth="1.5" />
            <text x="160" y="210" textAnchor="middle" fill="#A3E635" fontSize="14" fontFamily="monospace" fontWeight="800">12.4 CPS</text>
          </>
        );

      case 'reaction-time-test':
        return (
          <>
            <rect width="320" height="240" fill="#0E241E" />
            <circle cx="160" cy="112" r="95" fill="#22C55E" opacity="0.2" />
            <rect x="34" y="34" width="252" height="172" rx="18" fill="#14382B" stroke="#4ADE80" strokeWidth="3.5" />
            <path d="M174 56 L132 124 H162 L146 184 L192 110 H162 Z" fill="#A3E635" />
            <text x="72" y="186" fill="#DCFCE7" fontSize="16" fontFamily="monospace" fontWeight="800">192ms</text>
          </>
        );

      case 'spacebar-counter':
        return (
          <>
            <rect width="320" height="240" fill="#131B2E" />
            <circle cx="160" cy="128" r="96" fill="#A3E635" opacity="0.1" />
            {/* 3D keycap */}
            <rect x="34" y="92" width="252" height="72" rx="16" fill="#0B111E" />
            <rect x="34" y="82" width="252" height="68" rx="16" fill="#21314B" stroke="#A3E635" strokeWidth="3.5" />
            <rect x="112" y="114" width="96" height="8" rx="4" fill="#A3E635" />
            <text x="160" y="60" textAnchor="middle" fill="#F8FAFC" fontSize="22" fontFamily="monospace" fontWeight="800" letterSpacing="4">SPACE</text>
            <text x="160" y="200" textAnchor="middle" fill="#A3E635" fontSize="15" fontFamily="monospace" fontWeight="700">TAP FAST · 68 HITS</text>
          </>
        );

      case 'keyboard-tester':
        return (
          <>
            <rect width="320" height="240" fill="#121C2E" />
            <rect x="20" y="42" width="280" height="156" rx="16" fill="#1A2840" stroke="#2F4568" strokeWidth="2.5" />
            {[0, 1, 2].map((row) =>
              Array.from({ length: 7 }).map((_, col) => {
                const litLime = (row === 1 && (col === 1 || col === 2 || col === 3)) || (row === 0 && col === 5);
                const litCyan = row === 2 && col === 4;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={36 + col * 36 + row * 6}
                    y={58 + row * 38}
                    width="30"
                    height="30"
                    rx="6"
                    fill={litLime ? '#A3E635' : litCyan ? '#38BDF8' : '#263856'}
                    stroke={litLime ? '#D9F99D' : litCyan ? '#7DD3FC' : '#3B5278'}
                    strokeWidth="1.5"
                  />
                );
              })
            )}
            <rect x="78" y="170" width="164" height="18" rx="6" fill="#A3E635" />
          </>
        );

      case 'aim-trainer':
        return (
          <>
            <rect width="320" height="240" fill="#1A1526" />
            <circle cx="160" cy="120" r="88" fill="#EF4444" opacity="0.14" />
            <circle cx="160" cy="120" r="64" fill="#EF4444" />
            <circle cx="160" cy="120" r="44" fill="#F8FAFC" />
            <circle cx="160" cy="120" r="24" fill="#EF4444" />
            <circle cx="160" cy="120" r="9" fill="#A3E635" />
            <line x1="160" y1="30" x2="160" y2="66" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
            <line x1="160" y1="174" x2="160" y2="210" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
            <line x1="70" y1="120" x2="106" y2="120" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
            <line x1="214" y1="120" x2="250" y2="120" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 'visual-memory':
        return (
          <>
            <rect width="320" height="240" fill="#131B33" />
            <circle cx="160" cy="120" r="100" fill="#38BDF8" opacity="0.12" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const idx = r * 4 + c;
                const lit = [1, 5, 6, 9, 10, 14].includes(idx);
                return (
                  <rect
                    key={idx}
                    x={72 + c * 46}
                    y={32 + r * 46}
                    width="38"
                    height="38"
                    rx="9"
                    fill={lit ? '#A3E635' : '#202E4F'}
                    stroke={lit ? '#D9F99D' : '#314570'}
                    strokeWidth="2"
                  />
                );
              })
            )}
          </>
        );

      case 'number-memory':
        return (
          <>
            <rect width="320" height="240" fill="#141930" />
            <circle cx="250" cy="54" r="85" fill="#818CF8" opacity="0.18" />
            <rect x="28" y="54" width="264" height="96" rx="16" fill="#1E2747" stroke="#4F46E5" strokeWidth="2.5" />
            <text x="160" y="114" textAnchor="middle" fill="#F8FAFC" fontSize="38" fontFamily="monospace" fontWeight="800" letterSpacing="5">
              84927
            </text>
            <rect x="52" y="174" width="216" height="14" rx="7" fill="#1E2747" />
            <rect x="52" y="174" width="146" height="14" rx="7" fill="#A3E635" />
          </>
        );

      case 'sequence-memory':
        return (
          <>
            <rect width="320" height="240" fill="#131B2E" />
            <circle cx="70" cy="50" r="85" fill="#A3E635" opacity="0.12" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const idx = r * 3 + c;
                const step = idx === 0 ? '1' : idx === 4 ? '2' : idx === 5 ? '3' : idx === 7 ? '4' : null;
                const bg =
                  step === '1'
                    ? '#38BDF8'
                    : step === '2'
                      ? '#A3E635'
                      : step === '3'
                        ? '#FBBF24'
                        : step === '4'
                          ? '#F472B6'
                          : '#1E2C47';
                return (
                  <g key={idx} transform={`translate(${82 + c * 54}, ${42 + r * 54})`}>
                    <rect width="46" height="46" rx="11" fill={bg} stroke={step ? '#FFFFFF44' : '#31456B'} strokeWidth="2" />
                    {step && (
                      <text x="23" y="30" textAnchor="middle" fill="#0D1321" fontSize="20" fontFamily="monospace" fontWeight="800">
                        {step}
                      </text>
                    )}
                  </g>
                );
              })
            )}
          </>
        );

      case 'mental-math':
        return (
          <>
            <rect width="320" height="240" fill="#171B2E" />
            <circle cx="60" cy="190" r="95" fill="#F59E0B" opacity="0.15" />
            <rect x="30" y="34" width="260" height="114" rx="16" fill="#212845" stroke="#3B4775" strokeWidth="2.5" />
            <text x="160" y="104" textAnchor="middle" fill="#F8FAFC" fontSize="40" fontFamily="monospace" fontWeight="800">
              14 × 7
            </text>
            {[
              { x: 36, val: '92', hi: false },
              { x: 118, val: '98', hi: true },
              { x: 200, val: '104', hi: false },
            ].map((opt) => (
              <g key={opt.val} transform={`translate(${opt.x}, 166)`}>
                <rect width="84" height="42" rx="10" fill={opt.hi ? '#A3E635' : '#263154'} />
                <text x="42" y="27" textAnchor="middle" fill={opt.hi ? '#0D1321' : '#E2E8F0'} fontSize="18" fontFamily="monospace" fontWeight="800">
                  {opt.val}
                </text>
              </g>
            ))}
          </>
        );

      case 'memory-cards':
        return (
          <>
            <rect width="320" height="240" fill="#141F32" />
            <circle cx="160" cy="120" r="100" fill="#A855F7" opacity="0.12" />
            {[0, 1, 2].map((i) => {
              const matched = i === 0 || i === 2;
              return (
                <g key={i} transform={`translate(${38 + i * 86}, ${i === 1 ? 34 : 52})`}>
                  <rect
                    width="72"
                    height="136"
                    rx="14"
                    fill={matched ? '#213352' : '#18243A'}
                    stroke={matched ? '#A3E635' : '#384D70'}
                    strokeWidth="3"
                  />
                  {matched ? (
                    <polygon points="36,42 54,68 36,94 18,68" fill="#A3E635" />
                  ) : (
                    <circle cx="36" cy="68" r="16" fill="#38BDF8" opacity="0.85" />
                  )}
                </g>
              );
            })}
          </>
        );

      case 'color-challenge':
        return (
          <>
            <rect width="320" height="240" fill="#151929" />
            <rect x="30" y="28" width="260" height="92" rx="16" fill="#1F263D" stroke="#334066" strokeWidth="2.5" />
            <text x="160" y="90" textAnchor="middle" fill="#38BDF8" fontSize="42" fontFamily="sans-serif" fontWeight="900" letterSpacing="3">
              RED
            </text>
            {[
              { x: 30, bg: '#EF4444' },
              { x: 98, bg: '#38BDF8' },
              { x: 166, bg: '#A3E635' },
              { x: 234, bg: '#F59E0B' },
            ].map((b) => (
              <rect key={b.x} x={b.x} y="142" width="56" height="62" rx="12" fill={b.bg} />
            ))}
          </>
        );

      case '2048':
        return (
          <>
            <rect width="320" height="240" fill="#1B1926" />
            <rect x="52" y="18" width="216" height="204" rx="16" fill="#2A2638" stroke="#443F59" strokeWidth="2.5" />
            {[
              { v: '64', bg: '#EA580C', fg: '#FFF7ED' },
              { v: '256', bg: '#F59E0B', fg: '#0D1321' },
              { v: '512', bg: '#0D9488', fg: '#F0FDFA' },
              { v: '2048', bg: '#A3E635', fg: '#0D1321' },
            ].map((tile, i) => {
              const r = Math.floor(i / 2);
              const c = i % 2;
              return (
                <g key={tile.v} transform={`translate(${66 + c * 98}, ${32 + r * 92})`}>
                  <rect width="88" height="82" rx="12" fill={tile.bg} />
                  <text
                    x="44"
                    y="50"
                    textAnchor="middle"
                    fill={tile.fg}
                    fontSize={tile.v.length > 3 ? '24' : '28'}
                    fontFamily="monospace"
                    fontWeight="900"
                  >
                    {tile.v}
                  </text>
                </g>
              );
            })}
          </>
        );

      case 'snake-game':
        return (
          <>
            <rect width="320" height="240" fill="#0F221C" />
            <rect x="28" y="24" width="264" height="192" rx="16" fill="#143026" stroke="#225241" strokeWidth="2.5" />
            {[
              [62, 148],
              [90, 148],
              [118, 148],
              [146, 148],
              [146, 120],
              [146, 92],
              [174, 92],
              [202, 92],
            ].map(([x, y], i) => (
              <rect
                key={i}
                x={x}
                y={y}
                width="24"
                height="24"
                rx="6"
                fill={i === 7 ? '#D9F99D' : '#84CC16'}
                opacity={0.55 + i * 0.06}
              />
            ))}
            {/* Snake eyes */}
            <circle cx="218" cy="99" r="2.5" fill="#0D1321" />
            <circle cx="218" cy="109" r="2.5" fill="#0D1321" />
            {/* Apple */}
            <circle cx="248" cy="148" r="13" fill="#EF4444" />
            <rect x="246" y="130" width="4" height="8" rx="2" fill="#84CC16" />
          </>
        );

      case 'tic-tac-toe':
        return (
          <>
            <rect width="320" height="240" fill="#131C30" />
            <line x1="126" y1="30" x2="126" y2="210" stroke="#334A70" strokeWidth="6" strokeLinecap="round" />
            <line x1="194" y1="30" x2="194" y2="210" stroke="#334A70" strokeWidth="6" strokeLinecap="round" />
            <line x1="62" y1="90" x2="258" y2="90" stroke="#334A70" strokeWidth="6" strokeLinecap="round" />
            <line x1="62" y1="150" x2="258" y2="150" stroke="#334A70" strokeWidth="6" strokeLinecap="round" />
            {/* Winning X diagonal */}
            <path d="M78 44 L106 72 M106 44 L78 72" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            <path d="M146 106 L174 134 M174 106 L146 134" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            <path d="M214 166 L242 194 M242 166 L214 194" stroke="#A3E635" strokeWidth="7" strokeLinecap="round" />
            {/* O pieces */}
            <circle cx="228" cy="58" r="16" fill="none" stroke="#38BDF8" strokeWidth="6.5" />
            <circle cx="92" cy="180" r="16" fill="none" stroke="#38BDF8" strokeWidth="6.5" />
          </>
        );

      case 'minesweeper':
        return (
          <>
            <rect width="320" height="240" fill="#141C2B" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const revealed = r < 2 || (r === 2 && c < 3);
                const isFlag = r === 2 && c === 3;
                const isMine = r === 3 && c === 4;
                const label = r === 1 && c === 2 ? '2' : r === 1 && c === 3 ? '1' : r === 2 && c === 2 ? '3' : '';
                return (
                  <g key={`${r}-${c}`} transform={`translate(${48 + c * 46}, ${28 + r * 46})`}>
                    <rect
                      width="40"
                      height="40"
                      rx="7"
                      fill={isMine ? '#7F1D1D' : revealed ? '#1A2538' : '#2B3D5B'}
                      stroke={isMine ? '#EF4444' : '#3C5275'}
                      strokeWidth="2"
                    />
                    {label && (
                      <text
                        x="20"
                        y="27"
                        textAnchor="middle"
                        fill={label === '1' ? '#38BDF8' : label === '2' ? '#A3E635' : '#FB7185'}
                        fontSize="20"
                        fontFamily="monospace"
                        fontWeight="800"
                      >
                        {label}
                      </text>
                    )}
                    {isFlag && (
                      <path d="M15 30 V10 L30 16 L15 22" fill="#EF4444" stroke="#EF4444" strokeWidth="2.5" strokeLinejoin="round" />
                    )}
                    {isMine && <circle cx="20" cy="20" r="9" fill="#EF4444" />}
                  </g>
                );
              })
            )}
          </>
        );

      case 'connect-four':
        return (
          <>
            <rect width="320" height="240" fill="#131B36" />
            <rect x="44" y="26" width="232" height="188" rx="18" fill="#1D4ED8" stroke="#3B82F6" strokeWidth="3" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const isRed = (r === 3 && c === 1) || (r === 2 && c === 2) || (r === 1 && c === 3) || (r === 0 && c === 4);
                const isGold = (r === 3 && c === 2) || (r === 2 && c === 3) || (r === 3 && c === 3) || (r === 3 && c === 0);
                return (
                  <circle
                    key={`${r}-${c}`}
                    cx={78 + c * 41}
                    cy={58 + r * 41}
                    r="15"
                    fill={isRed ? '#F43F5E' : isGold ? '#FACC15' : '#0F172A'}
                  />
                );
              })
            )}
          </>
        );

      case 'word-typer':
        return (
          <>
            <rect width="320" height="240" fill="#111C2D" />
            <circle cx="160" cy="96" r="96" fill="#A3E635" opacity="0.12" />
            <rect x="30" y="48" width="260" height="92" rx="16" fill="#1A2942" stroke="#334B73" strokeWidth="2.5" />
            <text x="160" y="108" textAnchor="middle" fontSize="38" fontFamily="monospace" fontWeight="900" letterSpacing="4">
              <tspan fill="#A3E635">FAS</tspan>
              <tspan fill="#F8FAFC">TER</tspan>
            </text>
            <rect x="94" y="164" width="132" height="34" rx="10" fill="#A3E635" />
            <text x="160" y="187" textAnchor="middle" fill="#0D1321" fontSize="16" fontFamily="monospace" fontWeight="800">5× COMBO</text>
          </>
        );

      case 'word-scramble':
        return (
          <>
            <rect width="320" height="240" fill="#1A1830" />
            <circle cx="160" cy="120" r="100" fill="#F59E0B" opacity="0.12" />
            {[
              { ch: 'P', y: 74, bg: '#283457', fg: '#F8FAFC' },
              { ch: 'L', y: 98, bg: '#F59E0B', fg: '#0D1321' },
              { ch: 'A', y: 66, bg: '#A3E635', fg: '#0D1321' },
              { ch: 'Y', y: 92, bg: '#38BDF8', fg: '#0D1321' },
            ].map((t, i) => (
              <g key={i} transform={`translate(${40 + i * 62}, ${t.y})`}>
                <rect width="54" height="64" rx="12" fill={t.bg} stroke="#FFFFFF22" strokeWidth="2" />
                <text x="27" y="42" textAnchor="middle" fill={t.fg} fontSize="28" fontFamily="monospace" fontWeight="900">
                  {t.ch}
                </text>
              </g>
            ))}
          </>
        );

      case 'word-search':
        return (
          <>
            <rect width="320" height="240" fill="#131E33" />
            <rect x="34" y="34" width="252" height="172" rx="16" fill="#1C2C4A" stroke="#314975" strokeWidth="2.5" />
            {/* Highlight pill behind PLAY */}
            <rect x="50" y="50" width="174" height="40" rx="20" fill="#A3E635" />
            {[
              ['P', 'L', 'A', 'Y', 'X'],
              ['Q', 'W', 'O', 'R', 'D'],
              ['M', 'N', 'K', 'T', 'V'],
            ].map((row, r) =>
              row.map((ch, c) => {
                const found = r === 0 && c < 4;
                return (
                  <text
                    key={`${r}-${c}`}
                    x={74 + c * 43}
                    y={78 + r * 48}
                    textAnchor="middle"
                    fill={found ? '#0D1321' : '#CBD5E1'}
                    fontSize="24"
                    fontFamily="monospace"
                    fontWeight="800"
                  >
                    {ch}
                  </text>
                );
              })
            )}
          </>
        );

      case 'hangman':
        return (
          <>
            <rect width="320" height="240" fill="#18192C" />
            <circle cx="195" cy="96" r="85" fill="#A3E635" opacity="0.1" />
            <path d="M84 176 H162 M110 176 V42 H194 V64" stroke="#E2E8F0" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="194" cy="82" r="16" fill="none" stroke="#A3E635" strokeWidth="5" />
            <line x1="194" y1="98" x2="194" y2="136" stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
            <line x1="194" y1="108" x2="174" y2="124" stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
            <line x1="194" y1="108" x2="214" y2="124" stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
            <text x="160" y="210" textAnchor="middle" fill="#CBD5E1" fontSize="18" fontFamily="monospace" fontWeight="800" letterSpacing="7">
              W _ R D S
            </text>
          </>
        );

      case 'word-guessing':
        return (
          <>
            <rect width="320" height="240" fill="#131B2E" />
            {[
              [
                { ch: 'C', bg: '#26344F', fg: '#E2E8F0' },
                { ch: 'R', bg: '#F59E0B', fg: '#0D1321' },
                { ch: 'A', bg: '#26344F', fg: '#E2E8F0' },
                { ch: 'N', bg: '#26344F', fg: '#E2E8F0' },
                { ch: 'E', bg: '#22C55E', fg: '#0D1321' },
              ],
              [
                { ch: 'S', bg: '#22C55E', fg: '#0D1321' },
                { ch: 'C', bg: '#22C55E', fg: '#0D1321' },
                { ch: 'O', bg: '#22C55E', fg: '#0D1321' },
                { ch: 'R', bg: '#22C55E', fg: '#0D1321' },
                { ch: 'E', bg: '#22C55E', fg: '#0D1321' },
              ],
            ].map((row, r) =>
              row.map((t, c) => (
                <g key={`${r}-${c}`} transform={`translate(${32 + c * 53}, ${58 + r * 66})`}>
                  <rect width="46" height="54" rx="10" fill={t.bg} />
                  <text x="23" y="36" textAnchor="middle" fill={t.fg} fontSize="26" fontFamily="monospace" fontWeight="900">
                    {t.ch}
                  </text>
                </g>
              ))
            )}
          </>
        );

      // === Expansion Game-Specific Cover Art ===
      case 'sudoku':
        return (
          <>
            <rect width="320" height="240" fill="#101829" />
            <rect x="64" y="24" width="192" height="192" rx="12" fill="#18243A" stroke="#334155" strokeWidth="3" />
            <line x1="128" y1="24" x2="128" y2="216" stroke="#A3E635" strokeWidth="2.5" />
            <line x1="192" y1="24" x2="192" y2="216" stroke="#A3E635" strokeWidth="2.5" />
            <line x1="64" y1="88" x2="256" y2="88" stroke="#A3E635" strokeWidth="2.5" />
            <line x1="64" y1="152" x2="256" y2="152" stroke="#A3E635" strokeWidth="2.5" />
            {[
              { x: 96, y: 66, v: '5', c: '#F8FAFC' },
              { x: 160, y: 66, v: '3', c: '#A3E635' },
              { x: 224, y: 66, v: '7', c: '#F8FAFC' },
              { x: 96, y: 130, v: '6', c: '#38BDF8' },
              { x: 160, y: 130, v: '9', c: '#F8FAFC' },
              { x: 224, y: 130, v: '1', c: '#A3E635' },
              { x: 96, y: 194, v: '8', c: '#F8FAFC' },
              { x: 160, y: 194, v: '4', c: '#F8FAFC' },
              { x: 224, y: 194, v: '2', c: '#38BDF8' },
            ].map((n, i) => (
              <text key={i} x={n.x} y={n.y} textAnchor="middle" fill={n.c} fontSize="28" fontFamily="monospace" fontWeight="900">{n.v}</text>
            ))}
          </>
        );

      case 'typing-practice':
        return (
          <>
            <rect width="320" height="240" fill="#0F192B" />
            <circle cx="264" cy="44" r="88" fill="#A3E635" opacity="0.14" />
            {['A', 'S', 'D', 'F', 'J', 'K'].map((k, i) => (
              <g key={k} transform={`translate(${24 + i * 46}, ${i === 2 || i === 3 ? 62 : 78})`}>
                <rect width="40" height="48" rx="9" fill={i === 3 ? '#A3E635' : i === 2 ? '#38BDF8' : '#1E2D45'} stroke="#3B5278" strokeWidth="2" />
                <text x="20" y="31" textAnchor="middle" fill={i === 2 || i === 3 ? '#0D1321' : '#F8FAFC'} fontSize="20" fontFamily="monospace" fontWeight="900">{k}</text>
              </g>
            ))}
            <rect x="44" y="154" width="232" height="32" rx="10" fill="#18243A" stroke="#A3E635" strokeWidth="2" />
            <text x="160" y="175" textAnchor="middle" fill="#A3E635" fontSize="13" fontFamily="monospace" fontWeight="800">HOME ROW ACCURACY</text>
          </>
        );

      case 'typing-race':
        return (
          <>
            <rect width="320" height="240" fill="#14182B" />
            <circle cx="268" cy="46" r="90" fill="#FBBF24" opacity="0.14" />
            <rect x="26" y="42" width="268" height="26" rx="13" fill="#1E293B" />
            <rect x="26" y="42" width="224" height="26" rx="13" fill="#A3E635" />
            <rect x="26" y="88" width="268" height="26" rx="13" fill="#1E293B" />
            <rect x="26" y="88" width="174" height="26" rx="13" fill="#38BDF8" />
            <rect x="26" y="134" width="268" height="26" rx="13" fill="#1E293B" />
            <rect x="26" y="134" width="132" height="26" rx="13" fill="#FB7185" />
            <line x1="274" y1="30" x2="274" y2="174" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="6 6" />
            <text x="160" y="206" textAnchor="middle" fill="#FBBF24" fontSize="17" fontFamily="monospace" fontWeight="900">SPRINT · 94 WPM</text>
          </>
        );

      case 'key-reflex-sprint':
        return (
          <>
            <rect width="320" height="240" fill="#121829" />
            <circle cx="160" cy="112" r="88" fill="#38BDF8" opacity="0.12" />
            <rect x="114" y="44" width="92" height="92" rx="20" fill="#1B2B45" stroke="#38BDF8" strokeWidth="4" />
            <text x="160" y="106" textAnchor="middle" fill="#A3E635" fontSize="48" fontFamily="monospace" fontWeight="900">K</text>
            <polygon points="82,82 62,102 82,122" fill="#38BDF8" opacity="0.6" />
            <polygon points="238,82 258,102 238,122" fill="#38BDF8" opacity="0.6" />
            <rect x="64" y="164" width="192" height="32" rx="10" fill="#1E293B" stroke="#A3E635" strokeWidth="2" />
            <text x="160" y="185" textAnchor="middle" fill="#A3E635" fontSize="14" fontFamily="monospace" fontWeight="800">COMBO ×12 · FAST</text>
          </>
        );

      case 'verbal-memory':
        return (
          <>
            <rect width="320" height="240" fill="#131930" />
            <circle cx="80" cy="180" r="90" fill="#A78BFA" opacity="0.14" />
            <rect x="34" y="40" width="252" height="82" rx="14" fill="#1E2942" stroke="#A78BFA" strokeWidth="2.5" />
            <text x="160" y="91" textAnchor="middle" fill="#F8FAFC" fontSize="28" fontFamily="monospace" fontWeight="900">HORIZON</text>
            <rect x="40" y="146" width="110" height="48" rx="12" fill="#A3E635" />
            <text x="95" y="176" textAnchor="middle" fill="#0D1321" fontSize="18" fontFamily="monospace" fontWeight="900">SEEN</text>
            <rect x="170" y="146" width="110" height="48" rx="12" fill="#38BDF8" />
            <text x="225" y="176" textAnchor="middle" fill="#0D1321" fontSize="18" fontFamily="monospace" fontWeight="900">NEW</text>
          </>
        );

      case 'pattern-recognition':
        return (
          <>
            <rect width="320" height="240" fill="#141830" />
            <circle cx="240" cy="60" r="85" fill="#8B5CF6" opacity="0.16" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <g key={`${r}-${c}`} transform={`translate(${76 + c * 58}, ${34 + r * 58})`}>
                  <rect width="48" height="48" rx="10" fill={r === 2 && c === 2 ? '#A3E635' : '#1E2942'} stroke="#3B4D75" strokeWidth="2" />
                  {r === 2 && c === 2 ? (
                    <text x="24" y="33" textAnchor="middle" fill="#0D1321" fontSize="26" fontWeight="900">?</text>
                  ) : (c + r) % 2 === 0 ? (
                    <circle cx="24" cy="24" r="12" fill="#38BDF8" />
                  ) : (
                    <polygon points="24,10 38,36 10,36" fill="#FBBF24" />
                  )}
                </g>
              ))
            )}
          </>
        );

      case 'logic-puzzles':
        return (
          <>
            <rect width="320" height="240" fill="#111A2E" />
            <circle cx="64" cy="54" r="84" fill="#38BDF8" opacity="0.14" />
            <rect x="34" y="36" width="252" height="168" rx="16" fill="#182640" stroke="#334E73" strokeWidth="2.5" />
            {[0, 1, 2].map((r) => (
              <g key={r} transform={`translate(54, ${56 + r * 44})`}>
                <rect width="128" height="28" rx="7" fill="#233657" />
                <rect x="142" width="32" height="28" rx="7" fill={r === 0 ? '#A3E635' : '#1E293B'} stroke="#475569" strokeWidth="1.5" />
                <rect x="182" width="32" height="28" rx="7" fill={r === 1 ? '#38BDF8' : r === 2 ? '#FB7185' : '#1E293B'} stroke="#475569" strokeWidth="1.5" />
                <text x="158" y="19" textAnchor="middle" fill={r === 0 ? '#0B1120' : '#94A3B8'} fontSize="14" fontWeight="900">{r === 0 ? '✓' : '×'}</text>
                <text x="198" y="19" textAnchor="middle" fill="#0B1120" fontSize="14" fontWeight="900">{r > 0 ? '✓' : ''}</text>
              </g>
            ))}
          </>
        );

      case 'falling-words':
        return (
          <>
            <rect width="320" height="240" fill="#10182C" />
            <circle cx="256" cy="52" r="84" fill="#38BDF8" opacity="0.14" />
            <rect x="44" y="34" width="110" height="32" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
            <text x="99" y="55" textAnchor="middle" fill="#F8FAFC" fontSize="15" fontFamily="monospace" fontWeight="800">GALAXY</text>
            <rect x="164" y="94" width="114" height="32" rx="8" fill="#1E293B" stroke="#A3E635" strokeWidth="2" />
            <text x="221" y="115" textAnchor="middle" fill="#A3E635" fontSize="15" fontFamily="monospace" fontWeight="800">METEOR</text>
            <rect x="64" y="154" width="108" height="32" rx="8" fill="#1E293B" stroke="#FB7185" strokeWidth="2" />
            <text x="118" y="175" textAnchor="middle" fill="#FB7185" fontSize="15" fontFamily="monospace" fontWeight="800">ORBIT</text>
            <rect x="24" y="206" width="272" height="6" rx="3" fill="#FB7185" opacity="0.7" />
          </>
        );

      case 'spelling-challenge':
        return (
          <>
            <rect width="320" height="240" fill="#141B31" />
            <circle cx="62" cy="190" r="86" fill="#22C55E" opacity="0.14" />
            {['S', 'P', 'E', 'L', 'L'].map((ch, i) => (
              <g key={i} transform={`translate(${26 + i * 54}, 60)`}>
                <rect width="46" height="58" rx="11" fill={i === 2 ? '#A3E635' : '#1E2D45'} stroke="#38BDF8" strokeWidth="2" />
                <text x="23" y="38" textAnchor="middle" fill={i === 2 ? '#0D1321' : '#F8FAFC'} fontSize="26" fontFamily="monospace" fontWeight="900">{ch}</text>
              </g>
            ))}
            <rect x="66" y="148" width="188" height="36" rx="10" fill="#153226" stroke="#22C55E" strokeWidth="2" />
            <text x="160" y="172" textAnchor="middle" fill="#4ADE80" fontSize="15" fontFamily="monospace" fontWeight="800">✓ EXACT MATCH</text>
          </>
        );

      case 'anagrams':
        return (
          <>
            <rect width="320" height="240" fill="#181730" />
            {['S', 'T', 'A', 'R'].map((ch, i) => (
              <g key={ch} transform={`translate(${44 + i * 60}, 44)`}>
                <rect width="48" height="50" rx="10" fill="#FBBF24" />
                <text x="24" y="34" textAnchor="middle" fill="#0B1120" fontSize="24" fontFamily="monospace" fontWeight="900">{ch}</text>
              </g>
            ))}
            <path d="M90 112 C130 132 190 102 230 124" stroke="#38BDF8" strokeWidth="3.5" fill="none" strokeDasharray="6 4" />
            {['A', 'R', 'T', 'S'].map((ch, i) => (
              <g key={ch + i} transform={`translate(${44 + i * 60}, 144)`}>
                <rect width="48" height="50" rx="10" fill="#38BDF8" />
                <text x="24" y="34" textAnchor="middle" fill="#0B1120" fontSize="24" fontFamily="monospace" fontWeight="900">{ch}</text>
              </g>
            ))}
          </>
        );

      case 'word-chain':
        return (
          <>
            <rect width="320" height="240" fill="#101B2D" />
            <rect x="34" y="36" width="128" height="44" rx="12" fill="#1E2D45" stroke="#38BDF8" strokeWidth="2.5" />
            <text x="98" y="64" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontFamily="monospace" fontWeight="900">CAKE</text>
            <rect x="158" y="98" width="128" height="44" rx="12" fill="#1E2D45" stroke="#A3E635" strokeWidth="2.5" />
            <text x="222" y="126" textAnchor="middle" fill="#A3E635" fontSize="18" fontFamily="monospace" fontWeight="900">EAGLE</text>
            <rect x="34" y="160" width="128" height="44" rx="12" fill="#1E2D45" stroke="#FBBF24" strokeWidth="2.5" />
            <text x="98" y="188" textAnchor="middle" fill="#FBBF24" fontSize="18" fontFamily="monospace" fontWeight="900">ECHO</text>
            <path d="M138 80 L176 98 M176 142 L138 160" stroke="#94A3B8" strokeWidth="3" strokeDasharray="4 4" />
          </>
        );

      case 'daily-word-puzzle':
        return (
          <>
            <rect width="320" height="240" fill="#111C2C" />
            <circle cx="268" cy="40" r="82" fill="#A3E635" opacity="0.14" />
            {[
              ['C', 'R', 'A', 'N', 'E'],
              ['S', 'O', 'L', 'A', 'R'],
              ['P', 'R', 'I', 'S', 'M'],
            ].map((row, r) =>
              row.map((ch, c) => (
                <g key={`${r}-${c}`} transform={`translate(${40 + c * 48}, ${36 + r * 54})`}>
                  <rect
                    width="42"
                    height="44"
                    rx="8"
                    fill={r === 2 ? '#22C55E' : (r + c) % 3 === 0 ? '#EAB308' : '#1E293B'}
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <text
                    x="21"
                    y="29"
                    textAnchor="middle"
                    fill={r === 2 || (r + c) % 3 === 0 ? '#0B1120' : '#F8FAFC'}
                    fontSize="20"
                    fontFamily="monospace"
                    fontWeight="900"
                  >
                    {ch}
                  </text>
                </g>
              ))
            )}
            <text x="160" y="218" textAnchor="middle" fill="#A3E635" fontSize="13" fontFamily="monospace" fontWeight="800">DAILY SEEDED WORD</text>
          </>
        );

      case 'block-puzzle':
        return (
          <>
            <rect width="320" height="240" fill="#111827" />
            <rect x="64" y="22" width="192" height="196" rx="14" fill="#182234" stroke="#334155" strokeWidth="2.5" />
            {[
              { x: 80, y: 160, c: '#A3E635' },
              { x: 122, y: 160, c: '#A3E635' },
              { x: 164, y: 160, c: '#38BDF8' },
              { x: 206, y: 160, c: '#FBBF24' },
              { x: 80, y: 118, c: '#A3E635' },
              { x: 164, y: 118, c: '#38BDF8' },
              { x: 122, y: 60, c: '#FB7185' },
              { x: 164, y: 60, c: '#FB7185' },
            ].map((b, i) => (
              <rect key={i} x={b.x} y={b.y} width="36" height="36" rx="7" fill={b.c} />
            ))}
          </>
        );

      case 'tetromino-drop':
        return (
          <>
            <rect width="320" height="240" fill="#0E1426" />
            <rect x="78" y="18" width="164" height="204" rx="12" fill="#162038" stroke="#38BDF8" strokeWidth="2.5" />
            {/* Falling T-piece */}
            <rect x="116" y="40" width="28" height="28" rx="5" fill="#A78BFA" />
            <rect x="146" y="40" width="28" height="28" rx="5" fill="#A78BFA" />
            <rect x="176" y="40" width="28" height="28" rx="5" fill="#A78BFA" />
            <rect x="146" y="70" width="28" height="28" rx="5" fill="#A78BFA" />
            {/* Stacked bottom rows */}
            <rect x="86" y="186" width="28" height="28" rx="5" fill="#38BDF8" />
            <rect x="116" y="186" width="28" height="28" rx="5" fill="#38BDF8" />
            <rect x="176" y="186" width="28" height="28" rx="5" fill="#FBBF24" />
            <rect x="206" y="186" width="28" height="28" rx="5" fill="#FBBF24" />
            <rect x="86" y="156" width="28" height="28" rx="5" fill="#FB7185" />
            <rect x="206" y="156" width="28" height="28" rx="5" fill="#A3E635" />
          </>
        );

      case 'number-merge-drop':
        return (
          <>
            <rect width="320" height="240" fill="#12182C" />
            {[
              { x: 54, y: 146, v: '64', c: '#38BDF8' },
              { x: 126, y: 146, v: '128', c: '#A78BFA' },
              { x: 198, y: 146, v: '32', c: '#FB7185' },
              { x: 126, y: 66, v: '128', c: '#A3E635' },
            ].map((t, i) => (
              <g key={i} transform={`translate(${t.x}, ${t.y})`}>
                <rect width="62" height="62" rx="14" fill={t.c} />
                <text x="31" y="40" textAnchor="middle" fill="#0B1120" fontSize="22" fontFamily="monospace" fontWeight="900">{t.v}</text>
              </g>
            ))}
            <path d="M157 132 L157 142" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
            <text x="160" y="42" textAnchor="middle" fill="#A3E635" fontSize="15" fontFamily="monospace" fontWeight="800">DROP &amp; MERGE 256</text>
          </>
        );

      case 'maze-game':
        return (
          <>
            <rect width="320" height="240" fill="#0E1726" />
            <rect x="44" y="24" width="232" height="192" rx="14" fill="#162238" stroke="#334155" strokeWidth="3" />
            <path d="M44 84 H180 V140 H110 M216 24 V168 H150 M88 216 V140" stroke="#475569" strokeWidth="10" strokeLinecap="round" fill="none" />
            <circle cx="80" cy="56" r="14" fill="#38BDF8" />
            <rect x="228" y="176" width="26" height="26" rx="6" fill="#A3E635" />
          </>
        );

      case 'dungeon-dash':
        return (
          <>
            <rect width="320" height="240" fill="#161124" />
            <rect x="34" y="28" width="252" height="184" rx="14" fill="#23193A" stroke="#7C3AED" strokeWidth="3" />
            <path d="M34 94 H140 M184 94 H286 M140 28 V160 M184 94 V212" stroke="#4C1D95" strokeWidth="12" />
            <circle cx="84" cy="146" r="16" fill="#A3E635" />
            <polygon points="232,52 248,78 216,78" fill="#FB7185" />
            <polygon points="232,146 246,164 232,182 218,164" fill="#FBBF24" />
          </>
        );

      case 'treasure-hunter':
        return (
          <>
            <rect width="320" height="240" fill="#1B1810" />
            <rect x="34" y="26" width="252" height="188" rx="16" fill="#2C2415" stroke="#D97706" strokeWidth="3" />
            <path d="M64 176 Q116 94 178 134 T252 68" stroke="#FBBF24" strokeWidth="4" strokeDasharray="8 6" fill="none" />
            <circle cx="64" cy="176" r="12" fill="#38BDF8" />
            <path d="M238 54 L266 82 M266 54 L238 82" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
            <polygon points="160,104 174,122 160,140 146,122" fill="#FBBF24" />
          </>
        );

      case 'sliding-puzzle':
        return (
          <>
            <rect width="320" height="240" fill="#11192B" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const idx = r * 4 + c;
                return (
                  <g key={idx} transform={`translate(${64 + c * 48}, ${24 + r * 48})`}>
                    <rect width="42" height="42" rx="8" fill={r === 3 && c === 3 ? '#0B1120' : idx < 8 ? '#A3E635' : '#253552'} stroke="#334155" strokeWidth="1.5" />
                    {!(r === 3 && c === 3) && (
                      <text x="21" y="28" textAnchor="middle" fill={idx < 8 ? '#0D1321' : '#F8FAFC'} fontSize="18" fontFamily="monospace" fontWeight="900">{idx + 1}</text>
                    )}
                  </g>
                );
              })
            )}
          </>
        );

      case 'lights-out':
        return (
          <>
            <rect width="320" height="240" fill="#0D1424" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const on = (r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 1) || (r === 0 && c === 2);
                return (
                  <g key={`${r}-${c}`} transform={`translate(${64 + c * 48}, ${24 + r * 48})`}>
                    <rect width="42" height="42" rx="10" fill={on ? '#FBBF24' : '#18243A'} stroke={on ? '#FEF08A' : '#334155'} strokeWidth="2" />
                    {on && <circle cx="21" cy="21" r="8" fill="#FFFBEB" opacity="0.7" />}
                  </g>
                );
              })
            )}
          </>
        );

      case 'nonogram':
        return (
          <>
            <rect width="320" height="240" fill="#10182A" />
            <text x="96" y="42" fill="#94A3B8" fontSize="14" fontFamily="monospace" fontWeight="800">2   4   4   2</text>
            <text x="48" y="88" fill="#94A3B8" fontSize="14" fontFamily="monospace" fontWeight="800">2</text>
            <text x="48" y="130" fill="#94A3B8" fontSize="14" fontFamily="monospace" fontWeight="800">4</text>
            <text x="48" y="172" fill="#94A3B8" fontSize="14" fontFamily="monospace" fontWeight="800">4</text>
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const filled = r === 1 || r === 2 || c === 1 || c === 2;
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={78 + c * 44}
                    y={56 + r * 40}
                    width="38"
                    height="34"
                    rx="6"
                    fill={filled ? '#38BDF8' : '#1B2840'}
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                );
              })
            )}
          </>
        );

      case 'tower-of-hanoi':
        return (
          <>
            <rect width="320" height="240" fill="#11192B" />
            <rect x="30" y="190" width="260" height="16" rx="8" fill="#334155" />
            {[80, 160, 240].map((px) => <rect key={px} x={px - 4} y="60" width="8" height="130" rx="4" fill="#475569" />)}
            <rect x="42" y="166" width="76" height="20" rx="8" fill="#38BDF8" />
            <rect x="52" y="142" width="56" height="20" rx="8" fill="#FBBF24" />
            <rect x="138" y="166" width="44" height="20" rx="8" fill="#FB7185" />
            <rect x="224" y="166" width="32" height="20" rx="8" fill="#A3E635" />
          </>
        );

      case 'color-flood':
        return (
          <>
            <rect width="320" height="240" fill="#0F172A" />
            {[0, 1, 2, 3, 4].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const colors = ['#A3E635', '#38BDF8', '#FB7185', '#FBBF24', '#A78BFA'];
                const col = r < 2 && c < 3 ? '#A3E635' : colors[(r * 2 + c * 3) % 5];
                return <rect key={`${r}-${c}`} x={60 + c * 40} y={20 + r * 40} width="38" height="38" rx="6" fill={col} />;
              })
            )}
          </>
        );

      case 'water-sort':
        return (
          <>
            <rect width="320" height="240" fill="#101829" />
            {[0, 1, 2, 3].map((t) => (
              <g key={t} transform={`translate(${44 + t * 62}, 40)`}>
                <rect width="42" height="160" rx="20" fill="#1E293B" stroke="#64748B" strokeWidth="3" />
                <rect x="5" y="116" width="32" height="34" rx="6" fill={t % 2 === 0 ? '#A3E635' : '#38BDF8'} />
                <rect x="5" y="78" width="32" height="34" rx="6" fill={t === 0 ? '#FB7185' : '#FBBF24'} />
                {t < 3 && <rect x="5" y="40" width="32" height="34" rx="6" fill={t === 1 ? '#A3E635' : '#A78BFA'} />}
              </g>
            ))}
          </>
        );

      case 'bubble-shooter':
        return (
          <>
            <rect width="320" height="240" fill="#12182D" />
            {[
              { x: 64, y: 46, c: '#FB7185' },
              { x: 112, y: 46, c: '#FB7185' },
              { x: 160, y: 46, c: '#38BDF8' },
              { x: 208, y: 46, c: '#A3E635' },
              { x: 256, y: 46, c: '#A3E635' },
              { x: 88, y: 88, c: '#FBBF24' },
              { x: 136, y: 88, c: '#38BDF8' },
              { x: 184, y: 88, c: '#38BDF8' },
              { x: 232, y: 88, c: '#A78BFA' },
            ].map((b, i) => (
              <g key={i}>
                <circle cx={b.x} cy={b.y} r="21" fill={b.c} />
                <circle cx={b.x - 6} cy={b.y - 6} r="5" fill="#FFF" opacity="0.4" />
              </g>
            ))}
            <line x1="160" y1="204" x2="176" y2="116" stroke="#38BDF8" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="160" cy="204" r="18" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="3" />
          </>
        );

      case 'brick-breaker':
        return (
          <>
            <rect width="320" height="240" fill="#13192C" />
            {['#FB7185', '#FB923C', '#FBBF24', '#A3E635'].map((col, r) =>
              [0, 1, 2, 3, 4].map((c) => (
                <rect key={`${r}-${c}`} x={28 + c * 54} y={26 + r * 24} width="48" height="16" rx="4" fill={col} />
              ))
            )}
            <circle cx="160" cy="154" r="10" fill="#F8FAFC" />
            <rect x="112" y="198" width="96" height="14" rx="7" fill="#A3E635" />
          </>
        );

      case 'whack-a-mole':
        return (
          <>
            <rect width="320" height="240" fill="#13251D" />
            {[
              { x: 74, y: 86, up: false },
              { x: 160, y: 86, up: true },
              { x: 246, y: 86, up: false },
              { x: 114, y: 168, up: true },
              { x: 206, y: 168, up: false },
            ].map((h, i) => (
              <g key={i}>
                <ellipse cx={h.x} cy={h.y + 18} rx="34" ry="12" fill="#0A1711" />
                {h.up && (
                  <>
                    <rect x={h.x - 20} y={h.y - 22} width="40" height="40" rx="18" fill="#D97706" />
                    <circle cx={h.x - 7} cy={h.y - 6} r="3.5" fill="#0B1120" />
                    <circle cx={h.x + 7} cy={h.y - 6} r="3.5" fill="#0B1120" />
                    <ellipse cx={h.x} cy={h.y + 3} rx="6" ry="4" fill="#FCA5A5" />
                  </>
                )}
              </g>
            ))}
          </>
        );

      case 'balloon-pop':
        return (
          <>
            <rect width="320" height="240" fill="#111C33" />
            {[
              { x: 84, y: 92, c: '#FB7185' },
              { x: 160, y: 74, c: '#38BDF8' },
              { x: 236, y: 98, c: '#FBBF24' },
              { x: 124, y: 158, c: '#A3E635' },
            ].map((b, i) => (
              <g key={i}>
                <path d={`M${b.x} ${b.y + 34} Q${b.x + 8} ${b.y + 52} ${b.x - 4} ${b.y + 68}`} stroke="#94A3B8" strokeWidth="2" fill="none" />
                <ellipse cx={b.x} cy={b.y} rx="26" ry="32" fill={b.c} />
                <ellipse cx={b.x - 8} cy={b.y - 10} rx="6" ry="9" fill="#FFF" opacity="0.35" />
              </g>
            ))}
            <text x="218" y="176" fill="#A3E635" fontSize="22" fontFamily="monospace" fontWeight="900">POP!</text>
          </>
        );

      case 'fruit-slice':
        return (
          <>
            <rect width="320" height="240" fill="#1C1422" />
            <circle cx="104" cy="134" r="38" fill="#22C55E" />
            <circle cx="104" cy="134" r="30" fill="#FB7185" />
            <circle cx="216" cy="96" r="32" fill="#F97316" />
            <circle cx="216" cy="96" r="24" fill="#FDE047" />
            <line x1="42" y1="196" x2="278" y2="48" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />
            <line x1="54" y1="204" x2="282" y2="62" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          </>
        );

      case 'checkers':
        return (
          <>
            <rect width="320" height="240" fill="#1D1418" />
            <rect x="64" y="24" width="192" height="192" rx="12" fill="#2D1B22" stroke="#FB7185" strokeWidth="2.5" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <g key={`${r}-${c}`}>
                  <rect x={64 + c * 48} y={24 + r * 48} width="48" height="48" fill={(r + c) % 2 === 0 ? '#3E2530' : '#1B1115'} />
                  {(r === 0 && c === 1) || (r === 1 && c === 2) ? (
                    <circle cx={88 + c * 48} cy={48 + r * 48} r="16" fill="#FB7185" stroke="#FFE4E6" strokeWidth="2" />
                  ) : (r === 2 && c === 1) || (r === 3 && c === 2) ? (
                    <circle cx={88 + c * 48} cy={48 + r * 48} r="16" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
                  ) : null}
                </g>
              ))
            )}
          </>
        );

      case 'solitaire':
        return (
          <>
            <rect width="320" height="240" fill="#0B2A20" />
            <rect x="52" y="42" width="92" height="144" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" transform="rotate(-8 98 114)" />
            <text x="86" y="96" fill="#0F172A" fontSize="34" fontWeight="900">A♠</text>
            <rect x="148" y="48" width="96" height="148" rx="12" fill="#FFFFFF" stroke="#A3E635" strokeWidth="3.5" transform="rotate(6 196 122)" />
            <text x="196" y="132" textAnchor="middle" fill="#E11D48" fontSize="36" fontWeight="900">K♥</text>
          </>
        );

      case 'blackjack':
        return (
          <>
            <rect width="320" height="240" fill="#0E221D" />
            <rect x="56" y="38" width="92" height="144" rx="12" fill="#FFFFFF" stroke="#FBBF24" strokeWidth="3" transform="rotate(-6 102 110)" />
            <text x="102" y="102" textAnchor="middle" fill="#0F172A" fontSize="34" fontWeight="900">A♣</text>
            <rect x="154" y="46" width="92" height="144" rx="12" fill="#FFFFFF" stroke="#A3E635" strokeWidth="3" transform="rotate(8 200 118)" />
            <text x="200" y="128" textAnchor="middle" fill="#E11D48" fontSize="34" fontWeight="900">Q♦</text>
            <rect x="114" y="188" width="92" height="30" rx="8" fill="#FBBF24" />
            <text x="160" y="209" textAnchor="middle" fill="#0B1120" fontSize="18" fontFamily="monospace" fontWeight="900">21!</text>
          </>
        );

      case 'reversi':
        return (
          <>
            <rect width="320" height="240" fill="#0A241E" />
            <rect x="64" y="24" width="192" height="192" rx="12" fill="#114033" stroke="#34D399" strokeWidth="3" />
            {[1, 2, 3].map((i) => (
              <g key={i}>
                <line x1={64 + i * 48} y1="24" x2={64 + i * 48} y2="216" stroke="#1E5E4B" strokeWidth="2" />
                <line x1="64" y1={24 + i * 48} x2="256" y2={24 + i * 48} stroke="#1E5E4B" strokeWidth="2" />
              </g>
            ))}
            <circle cx="136" cy="96" r="17" fill="#F8FAFC" />
            <circle cx="184" cy="144" r="17" fill="#F8FAFC" />
            <circle cx="184" cy="96" r="17" fill="#0B1120" stroke="#A3E635" strokeWidth="2" />
            <circle cx="136" cy="144" r="17" fill="#0B1120" stroke="#A3E635" strokeWidth="2" />
          </>
        );

      case 'gomoku':
        return (
          <>
            <rect width="320" height="240" fill="#211A12" />
            <rect x="52" y="24" width="216" height="192" rx="12" fill="#3B2E1E" stroke="#D97706" strokeWidth="2.5" />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <line x1={80 + i * 40} y1="42" x2={80 + i * 40} y2="198" stroke="#785B38" strokeWidth="2" />
                <line x1="74" y1={46 + i * 38} x2="246" y2={46 + i * 38} stroke="#785B38" strokeWidth="2" />
              </g>
            ))}
            {[0, 1, 2, 3, 4].map((k) => (
              <circle key={k} cx={80 + k * 40} cy={198 - k * 38} r="13" fill="#0F172A" stroke="#FBBF24" strokeWidth="2" />
            ))}
            <circle cx="120" cy="84" r="13" fill="#F8FAFC" />
            <circle cx="200" cy="160" r="13" fill="#F8FAFC" />
          </>
        );

      case 'high-low-cards':
        return (
          <>
            <rect width="320" height="240" fill="#13192D" />
            <rect x="112" y="34" width="96" height="148" rx="14" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="3.5" />
            <text x="160" y="122" textAnchor="middle" fill="#0F172A" fontSize="42" fontWeight="900">9♠</text>
            <polygon points="56,94 84,126 28,126" fill="#22C55E" />
            <polygon points="264,132 292,100 236,100" fill="#FB7185" />
            <text x="160" y="212" textAnchor="middle" fill="#38BDF8" fontSize="15" fontFamily="monospace" fontWeight="900">HIGHER OR LOWER</text>
          </>
        );

      case 'highway-racer':
        return (
          <>
            <rect width="320" height="240" fill="#0F172A" />
            <rect x="70" y="0" width="180" height="240" fill="#1E293B" />
            <rect x="64" y="0" width="6" height="240" fill="#A3E635" />
            <rect x="250" y="0" width="6" height="240" fill="#A3E635" />
            {[20, 72, 124, 176].map((y) => <rect key={y} x="157" y={y} width="6" height="28" rx="3" fill="#94A3B8" />)}
            <rect x="104" y="42" width="38" height="64" rx="10" fill="#FB7185" />
            <rect x="178" y="132" width="40" height="68" rx="10" fill="#A3E635" />
            <rect x="184" y="148" width="28" height="18" rx="4" fill="#0F172A" />
          </>
        );

      case 'drift-circuit':
        return (
          <>
            <rect width="320" height="240" fill="#121826" />
            <ellipse cx="160" cy="120" rx="116" ry="76" fill="none" stroke="#334155" strokeWidth="36" />
            <ellipse cx="160" cy="120" rx="116" ry="76" fill="none" stroke="#FBBF24" strokeWidth="3" strokeDasharray="12 10" />
            <rect x="218" y="88" width="34" height="54" rx="9" fill="#38BDF8" transform="rotate(-26 235 115)" />
            <path d="M220 144 Q198 176 156 190" stroke="#94A3B8" strokeWidth="4" fill="none" opacity="0.6" />
          </>
        );

      case 'moto-stunt-bike':
        return (
          <>
            <rect width="320" height="240" fill="#171429" />
            <polygon points="0,204 146,144 196,204" fill="#334155" />
            <polygon points="210,204 320,174 320,204" fill="#334155" />
            <g transform="translate(132, 66) rotate(-22)">
              <circle cx="12" cy="44" r="15" fill="none" stroke="#A3E635" strokeWidth="5" />
              <circle cx="62" cy="44" r="15" fill="none" stroke="#A3E635" strokeWidth="5" />
              <path d="M12 44 L36 18 L62 44 M24 22 L48 18" stroke="#FB923C" strokeWidth="6" strokeLinecap="round" fill="none" />
            </g>
            <text x="160" y="226" textAnchor="middle" fill="#FBBF24" fontSize="14" fontFamily="monospace" fontWeight="900">FLIP STUNT ×3</text>
          </>
        );

      case 'traffic-dodge-bike':
        return (
          <>
            <rect width="320" height="240" fill="#111827" />
            <rect x="64" y="0" width="192" height="240" fill="#1E293B" />
            <line x1="128" y1="0" x2="128" y2="240" stroke="#475569" strokeWidth="3" strokeDasharray="10 10" />
            <line x1="192" y1="0" x2="192" y2="240" stroke="#475569" strokeWidth="3" strokeDasharray="10 10" />
            <rect x="78" y="34" width="36" height="62" rx="8" fill="#FBBF24" />
            <rect x="206" y="74" width="36" height="62" rx="8" fill="#FB7185" />
            <rect x="150" y="142" width="20" height="58" rx="9" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="2.5" />
          </>
        );

      case 'parking-master':
        return (
          <>
            <rect width="320" height="240" fill="#131B2C" />
            <rect x="196" y="34" width="84" height="172" rx="10" fill="#152922" stroke="#A3E635" strokeWidth="3.5" strokeDasharray="8 6" />
            <text x="238" y="132" textAnchor="middle" fill="#A3E635" fontSize="42" fontFamily="monospace" fontWeight="900">P</text>
            <rect x="52" y="114" width="44" height="78" rx="10" fill="#38BDF8" transform="rotate(24 74 153)" />
            <path d="M108 134 Q158 92 214 106" stroke="#FBBF24" strokeWidth="3.5" strokeDasharray="6 5" fill="none" />
          </>
        );

      case 'drag-strip-sprint':
        return (
          <>
            <rect width="320" height="240" fill="#151324" />
            <rect x="24" y="64" width="272" height="112" rx="12" fill="#1E293B" />
            <line x1="24" y1="120" x2="296" y2="120" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="10 8" />
            <rect x="158" y="76" width="76" height="32" rx="9" fill="#A3E635" />
            <rect x="96" y="132" width="76" height="32" rx="9" fill="#FB7185" />
            <circle cx="52" cy="36" r="10" fill="#EF4444" />
            <circle cx="82" cy="36" r="10" fill="#FBBF24" />
            <circle cx="112" cy="36" r="10" fill="#22C55E" />
            <text x="214" y="42" fill="#A3E635" fontSize="16" fontFamily="monospace" fontWeight="900">SHIFT NOW!</text>
          </>
        );

      case 'cricket-batting':
        return (
          <>
            <rect width="320" height="240" fill="#0B2E22" />
            <rect x="122" y="20" width="76" height="200" rx="8" fill="#B48A5A" opacity="0.72" />
            <rect x="148" y="32" width="4" height="34" fill="#FEF08A" />
            <rect x="158" y="32" width="4" height="34" fill="#FEF08A" />
            <rect x="168" y="32" width="4" height="34" fill="#FEF08A" />
            <circle cx="160" cy="142" r="16" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2.5" />
            <text x="160" y="204" textAnchor="middle" fill="#A3E635" fontSize="20" fontFamily="monospace" fontWeight="900">SIX! · 6</text>
          </>
        );

      case 'super-over-cricket':
        return (
          <>
            <rect width="320" height="240" fill="#0E2538" />
            <circle cx="264" cy="48" r="80" fill="#38BDF8" opacity="0.16" />
            <rect x="36" y="34" width="248" height="72" rx="14" fill="#172C42" stroke="#38BDF8" strokeWidth="2.5" />
            <text x="160" y="64" textAnchor="middle" fill="#94A3B8" fontSize="13" fontFamily="monospace" fontWeight="800">SUPER OVER · 6 BALLS</text>
            <text x="160" y="94" textAnchor="middle" fill="#A3E635" fontSize="24" fontFamily="monospace" fontWeight="900">6 · 4 · 6 · 4</text>
            <circle cx="160" cy="166" r="24" fill="#F8FAFC" stroke="#E11D48" strokeWidth="4" />
            <path d="M144 150 Q160 166 176 182" stroke="#E11D48" strokeWidth="3" fill="none" />
          </>
        );

      case 'penalty-shootout':
        return (
          <>
            <rect width="320" height="240" fill="#0B2E22" />
            <rect x="44" y="30" width="232" height="114" rx="8" fill="none" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="160" cy="164" r="26" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3" />
            <polygon points="160,150 172,160 168,174 152,174 148,160" fill="#0F172A" />
            <circle cx="222" cy="72" r="14" fill="#A3E635" />
            <path d="M174 142 Q204 114 218 84" stroke="#A3E635" strokeWidth="3.5" strokeDasharray="6 5" fill="none" />
          </>
        );

      case 'free-kick-football':
        return (
          <>
            <rect width="320" height="240" fill="#0D3324" />
            <rect x="52" y="24" width="216" height="90" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="4.5" />
            {/* Wall silhouettes */}
            {[114, 146, 178].map((x) => (
              <rect key={x} x={x} y="96" width="22" height="52" rx="8" fill="#FB7185" />
            ))}
            <circle cx="102" cy="188" r="18" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M116 174 Q212 138 228 58" stroke="#FBBF24" strokeWidth="4" strokeDasharray="7 5" fill="none" />
            <circle cx="228" cy="54" r="10" fill="#A3E635" />
          </>
        );

      case 'basketball-hoops':
        return (
          <>
            <rect width="320" height="240" fill="#1E1624" />
            <rect x="96" y="28" width="128" height="74" rx="8" fill="#1E293B" stroke="#F8FAFC" strokeWidth="4" />
            <rect x="134" y="56" width="52" height="36" fill="none" stroke="#FB923C" strokeWidth="3" />
            <line x1="124" y1="96" x2="196" y2="96" stroke="#F97316" strokeWidth="7" strokeLinecap="round" />
            <circle cx="160" cy="166" r="34" fill="#F97316" stroke="#7C2D12" strokeWidth="4" />
          </>
        );

      case 'hoop-arcade-dash':
        return (
          <>
            <rect width="320" height="240" fill="#18122B" />
            <rect x="196" y="38" width="90" height="58" rx="8" fill="#231D3D" stroke="#38BDF8" strokeWidth="3.5" />
            <line x1="214" y1="94" x2="268" y2="94" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
            <path d="M74 176 Q142 30 238 82" stroke="#A3E635" strokeWidth="4" strokeDasharray="7 6" fill="none" />
            <circle cx="74" cy="176" r="24" fill="#F97316" stroke="#FEF08A" strokeWidth="3" />
            <text x="116" y="218" fill="#A3E635" fontSize="15" fontFamily="monospace" fontWeight="900">SWISH STREAK ×5</text>
          </>
        );

      case 'table-tennis-rally':
        return (
          <>
            <rect width="320" height="240" fill="#0B2239" />
            <rect x="34" y="42" width="252" height="156" rx="10" fill="#144272" stroke="#F8FAFC" strokeWidth="3.5" />
            <line x1="160" y1="42" x2="160" y2="198" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="78" cy="120" r="24" fill="#EF4444" stroke="#FCA5A5" strokeWidth="3" />
            <circle cx="242" cy="120" r="24" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="3" />
            <circle cx="176" cy="96" r="10" fill="#FBBF24" />
          </>
        );

      case 'space-shooter':
        return (
          <>
            <rect width="320" height="240" fill="#060B18" />
            <circle cx="60" cy="50" r="3" fill="#F8FAFC" />
            <circle cx="260" cy="70" r="2.5" fill="#F8FAFC" />
            <polygon points="160,134 134,194 160,180 186,194" fill="#A3E635" />
            <rect x="157" y="80" width="6" height="40" rx="3" fill="#38BDF8" />
            <circle cx="102" cy="64" r="20" fill="#FB7185" />
            <circle cx="220" cy="68" r="18" fill="#38BDF8" />
            <circle cx="160" cy="48" r="15" fill="#FBBF24" />
          </>
        );

      case 'asteroid-blaster':
        return (
          <>
            <rect width="320" height="240" fill="#080D1B" />
            <polygon points="78,44 114,56 108,92 68,88 54,62" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <polygon points="222,42 264,54 256,98 214,92 204,64" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <polygon points="236,154 268,166 254,198 224,186" fill="#475569" stroke="#94A3B8" strokeWidth="3" />
            <polygon points="160,118 142,162 160,152 178,162" fill="none" stroke="#A3E635" strokeWidth="4" />
            <line x1="160" y1="106" x2="196" y2="74" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
          </>
        );

      case 'archery-range':
        return (
          <>
            <rect width="320" height="240" fill="#102028" />
            <circle cx="160" cy="120" r="76" fill="#F8FAFC" />
            <circle cx="160" cy="120" r="58" fill="#0F172A" />
            <circle cx="160" cy="120" r="42" fill="#38BDF8" />
            <circle cx="160" cy="120" r="26" fill="#EF4444" />
            <circle cx="160" cy="120" r="11" fill="#FBBF24" />
            <line x1="252" y1="42" x2="164" y2="118" stroke="#A3E635" strokeWidth="5" strokeLinecap="round" />
          </>
        );

      case 'laser-defense':
        return (
          <>
            <rect width="320" height="240" fill="#0A1022" />
            <circle cx="160" cy="120" r="28" fill="#1E293B" stroke="#38BDF8" strokeWidth="4" />
            <line x1="160" y1="120" x2="62" y2="54" stroke="#FB7185" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="160" y1="120" x2="262" y2="68" stroke="#A3E635" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="62" cy="54" r="14" fill="#FB7185" />
            <circle cx="262" cy="68" r="14" fill="#FBBF24" />
            <circle cx="96" cy="186" r="14" fill="#A78BFA" />
          </>
        );

      case 'space-invaders-retro':
        return (
          <>
            <rect width="320" height="240" fill="#090C18" />
            {[0, 1, 2, 3].map((c) => (
              <g key={c} transform={`translate(${44 + c * 64}, 44)`}>
                <rect x="6" y="0" width="28" height="18" rx="3" fill="#A3E635" />
                <rect x="0" y="8" width="40" height="12" rx="2" fill="#A3E635" />
                <rect x="10" y="6" width="6" height="6" fill="#090C18" />
                <rect x="24" y="6" width="6" height="6" fill="#090C18" />
              </g>
            ))}
            <rect x="140" y="182" width="40" height="18" rx="4" fill="#38BDF8" />
            <rect x="155" y="170" width="10" height="14" fill="#38BDF8" />
            <rect x="157" y="114" width="6" height="32" rx="3" fill="#FBBF24" />
          </>
        );

      case 'tower-defense':
        return (
          <>
            <rect width="320" height="240" fill="#0F1B2D" />
            <path d="M24 72 H224 V168 H296" stroke="#334155" strokeWidth="26" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="82" y="106" width="44" height="44" rx="10" fill="#A3E635" />
            <rect x="152" y="106" width="44" height="44" rx="10" fill="#38BDF8" />
            <rect x="242" y="42" width="44" height="44" rx="10" fill="#FBBF24" />
            <circle cx="120" cy="72" r="11" fill="#FB7185" />
            <circle cx="170" cy="72" r="11" fill="#FB7185" />
          </>
        );

      case 'battleship':
        return (
          <>
            <rect width="320" height="240" fill="#0A1E33" />
            <rect x="52" y="24" width="216" height="192" rx="12" fill="#102C4A" stroke="#38BDF8" strokeWidth="2.5" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <line x1={52 + (i + 1) * 43} y1="24" x2={52 + (i + 1) * 43} y2="216" stroke="#1E4B78" strokeWidth="1.5" />
                <line x1="52" y1={24 + (i + 1) * 38} x2="268" y2={24 + (i + 1) * 38} stroke="#1E4B78" strokeWidth="1.5" />
              </g>
            ))}
            <rect x="98" y="68" width="122" height="28" rx="14" fill="#64748B" />
            <circle cx="138" cy="82" r="9" fill="#EF4444" />
            <circle cx="182" cy="82" r="9" fill="#EF4444" />
            <circle cx="116" cy="158" r="8" fill="#F8FAFC" opacity="0.7" />
          </>
        );

      case 'city-builder-mini':
        return (
          <>
            <rect width="320" height="240" fill="#0F2231" />
            <rect x="0" y="180" width="320" height="60" fill="#143D32" />
            <rect x="44" y="106" width="48" height="80" rx="6" fill="#38BDF8" />
            <rect x="108" y="64" width="56" height="122" rx="6" fill="#A3E635" />
            <rect x="180" y="88" width="50" height="98" rx="6" fill="#FBBF24" />
            <rect x="244" y="122" width="42" height="64" rx="6" fill="#A78BFA" />
            <circle cx="268" cy="48" r="18" fill="#FDE047" />
          </>
        );

      case 'lemonade-tycoon':
        return (
          <>
            <rect width="320" height="240" fill="#231D0F" />
            <circle cx="160" cy="112" r="64" fill="#FACC15" stroke="#FEF08A" strokeWidth="5" />
            <circle cx="160" cy="112" r="46" fill="none" stroke="#CA8A04" strokeWidth="3" strokeDasharray="10 8" />
            <text x="160" y="124" textAnchor="middle" fill="#422006" fontSize="34" fontFamily="monospace" fontWeight="900">$2.50</text>
            <text x="160" y="210" textAnchor="middle" fill="#FDE047" fontSize="16" fontFamily="monospace" fontWeight="900">PROFIT TYCOON</text>
          </>
        );

      case 'idle-factory':
        return (
          <>
            <rect width="320" height="240" fill="#131926" />
            <rect x="24" y="148" width="272" height="28" rx="14" fill="#334155" />
            {[56, 118, 180, 242].map((x) => (
              <rect key={x} x={x} y="108" width="34" height="34" rx="7" fill="#A3E635" />
            ))}
            <circle cx="96" cy="60" r="24" fill="none" stroke="#38BDF8" strokeWidth="8" strokeDasharray="12 6" />
            <circle cx="220" cy="60" r="24" fill="none" stroke="#FBBF24" strokeWidth="8" strokeDasharray="12 6" />
            <text x="160" y="212" textAnchor="middle" fill="#38BDF8" fontSize="15" fontFamily="monospace" fontWeight="900">+420 UNITS / SEC</text>
          </>
        );

      case 'math-sprint':
        return (
          <>
            <rect width="320" height="240" fill="#131932" />
            <rect x="34" y="36" width="252" height="92" rx="16" fill="#1E284B" stroke="#3B4D85" strokeWidth="2.5" />
            <text x="160" y="96" textAnchor="middle" fill="#A3E635" fontSize="38" fontFamily="monospace" fontWeight="900">12 × 9 = ?</text>
            {['+', '−', '×', '÷'].map((op, i) => (
              <g key={op} transform={`translate(${40 + i * 64}, 150)`}>
                <rect width="48" height="48" rx="12" fill={i === 2 ? '#A3E635' : '#26345C'} />
                <text x="24" y="33" textAnchor="middle" fill={i === 2 ? '#0D1321' : '#F8FAFC'} fontSize="24" fontWeight="900">{op}</text>
              </g>
            ))}
          </>
        );

      case 'fraction-match':
        return (
          <>
            <rect width="320" height="240" fill="#141831" />
            <circle cx="96" cy="116" r="54" fill="#1E294D" stroke="#38BDF8" strokeWidth="4" />
            <path d="M96 116 L96 62 A54 54 0 1 1 42 116 Z" fill="#38BDF8" />
            <text x="228" y="106" textAnchor="middle" fill="#A3E635" fontSize="34" fontFamily="monospace" fontWeight="900">3/4</text>
            <text x="228" y="144" textAnchor="middle" fill="#F8FAFC" fontSize="24" fontFamily="monospace" fontWeight="800">= 75%</text>
          </>
        );

      case 'prime-hunter':
        return (
          <>
            <rect width="320" height="240" fill="#111A30" />
            {[
              { x: 46, y: 46, v: '17', p: true },
              { x: 126, y: 46, v: '24', p: false },
              { x: 206, y: 46, v: '53', p: true },
              { x: 46, y: 126, v: '91', p: false },
              { x: 126, y: 126, v: '97', p: true },
              { x: 206, y: 126, v: '49', p: false },
            ].map((n, i) => (
              <g key={i} transform={`translate(${n.x}, ${n.y})`}>
                <rect width="68" height="62" rx="14" fill={n.p ? '#A3E635' : '#1E2942'} stroke={n.p ? '#BEF264' : '#334155'} strokeWidth="2" />
                <text x="34" y="40" textAnchor="middle" fill={n.p ? '#0B1120' : '#94A3B8'} fontSize="24" fontFamily="monospace" fontWeight="900">{n.v}</text>
              </g>
            ))}
          </>
        );

      case 'equation-builder':
        return (
          <>
            <rect width="320" height="240" fill="#141930" />
            <text x="160" y="64" textAnchor="middle" fill="#FBBF24" fontSize="28" fontFamily="monospace" fontWeight="900">TARGET: 24</text>
            {['8', '×', '3', '='].map((t, i) => (
              <g key={i} transform={`translate(${36 + i * 64}, 96)`}>
                <rect width="54" height="58" rx="12" fill={i % 2 === 0 ? '#38BDF8' : '#1E294D'} />
                <text x="27" y="38" textAnchor="middle" fill={i % 2 === 0 ? '#0B1120' : '#A3E635'} fontSize="28" fontFamily="monospace" fontWeight="900">{t}</text>
              </g>
            ))}
            <text x="160" y="198" textAnchor="middle" fill="#A3E635" fontSize="15" fontFamily="monospace" fontWeight="800">BUILD THE FORMULA</text>
          </>
        );

      case 'times-tables-pro':
        return (
          <>
            <rect width="320" height="240" fill="#121B33" />
            {[1, 2, 3].map((r) =>
              [1, 2, 3].map((c) => (
                <g key={`${r}-${c}`} transform={`translate(${54 + (c - 1) * 74}, ${30 + (r - 1) * 62})`}>
                  <rect width="64" height="52" rx="10" fill={r === 2 && c === 3 ? '#A3E635' : '#1E2A4A'} stroke="#38BDF8" strokeWidth="1.5" />
                  <text x="32" y="34" textAnchor="middle" fill={r === 2 && c === 3 ? '#0B1120' : '#F8FAFC'} fontSize="19" fontFamily="monospace" fontWeight="900">{`${r * 3}×${c * 2}`}</text>
                </g>
              ))
            )}
          </>
        );

      case 'world-capitals-quiz':
        return (
          <>
            <rect width="320" height="240" fill="#0F1B33" />
            <circle cx="160" cy="96" r="56" fill="#163056" stroke="#38BDF8" strokeWidth="4" />
            <ellipse cx="160" cy="96" rx="28" ry="56" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
            <line x1="104" y1="96" x2="216" y2="96" stroke="#38BDF8" strokeWidth="2.5" />
            <rect x="44" y="172" width="108" height="36" rx="10" fill="#A3E635" />
            <text x="98" y="195" textAnchor="middle" fill="#0B1120" fontSize="14" fontFamily="monospace" fontWeight="900">TOKYO</text>
            <rect x="168" y="172" width="108" height="36" rx="10" fill="#233457" />
            <text x="222" y="195" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontFamily="monospace" fontWeight="900">OSAKA</text>
          </>
        );

      case 'science-trivia':
        return (
          <>
            <rect width="320" height="240" fill="#10182E" />
            <ellipse cx="160" cy="116" rx="74" ry="28" fill="none" stroke="#38BDF8" strokeWidth="3.5" transform="rotate(30 160 116)" />
            <ellipse cx="160" cy="116" rx="74" ry="28" fill="none" stroke="#A3E635" strokeWidth="3.5" transform="rotate(-30 160 116)" />
            <ellipse cx="160" cy="116" rx="74" ry="28" fill="none" stroke="#A78BFA" strokeWidth="3.5" transform="rotate(90 160 116)" />
            <circle cx="160" cy="116" r="14" fill="#FBBF24" />
          </>
        );

      case 'flag-matcher':
        return (
          <>
            <rect width="320" height="240" fill="#13192D" />
            <rect x="64" y="44" width="192" height="114" rx="12" fill="#1E293B" stroke="#F8FAFC" strokeWidth="3" />
            <rect x="64" y="44" width="64" height="114" rx="10" fill="#38BDF8" />
            <rect x="128" y="44" width="64" height="114" fill="#F8FAFC" />
            <rect x="192" y="44" width="64" height="114" rx="10" fill="#FB7185" />
            <text x="160" y="198" textAnchor="middle" fill="#A3E635" fontSize="16" fontFamily="monospace" fontWeight="900">MATCH THE FLAG</text>
          </>
        );

      case 'history-timeline':
        return (
          <>
            <rect width="320" height="240" fill="#1C1712" />
            <line x1="34" y1="120" x2="286" y2="120" stroke="#FBBF24" strokeWidth="4" />
            {[
              { x: 68, y: '1776', top: true },
              { x: 160, y: '1969', top: false },
              { x: 252, y: '1991', top: true },
            ].map((ev) => (
              <g key={ev.y}>
                <circle cx={ev.x} cy="120" r="10" fill="#A3E635" />
                <rect x={ev.x - 36} y={ev.top ? 54 : 148} width="72" height="36" rx="9" fill="#2D2418" stroke="#FBBF24" strokeWidth="2" />
                <text x={ev.x} y={ev.top ? 78 : 172} textAnchor="middle" fill="#FEF08A" fontSize="16" fontFamily="monospace" fontWeight="900">{ev.y}</text>
              </g>
            ))}
          </>
        );

      case 'general-knowledge-quiz':
        return (
          <>
            <rect width="320" height="240" fill="#141830" />
            <circle cx="160" cy="94" r="54" fill="#1E294D" stroke="#A78BFA" strokeWidth="4" />
            <text x="160" y="114" textAnchor="middle" fill="#A3E635" fontSize="50" fontFamily="monospace" fontWeight="900">?</text>
            <rect x="34" y="170" width="118" height="38" rx="10" fill="#A3E635" />
            <text x="93" y="194" textAnchor="middle" fill="#0B1120" fontSize="15" fontFamily="monospace" fontWeight="900">A · TRUE</text>
            <rect x="168" y="170" width="118" height="38" rx="10" fill="#26355E" />
            <text x="227" y="194" textAnchor="middle" fill="#E2E8F0" fontSize="15" fontFamily="monospace" fontWeight="900">B · FACT</text>
          </>
        );

      case 'pixel-art-studio':
        return (
          <>
            <rect width="320" height="240" fill="#121828" />
            {[0, 1, 2, 3, 4].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const heart = (r === 1 && (c === 1 || c === 3)) || (r === 2 && c >= 0 && c <= 4) || (r === 3 && c >= 1 && c <= 3) || (r === 4 && c === 2);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={68 + c * 37}
                    y={28 + r * 37}
                    width="33"
                    height="33"
                    rx="4"
                    fill={heart ? '#FB7185' : '#1E293B'}
                  />
                );
              })
            )}
          </>
        );

      case 'free-sketch-pad':
        return (
          <>
            <rect width="320" height="240" fill="#111A29" />
            <rect x="28" y="24" width="264" height="192" rx="14" fill="#182438" stroke="#334155" strokeWidth="2.5" />
            <path d="M56 156 Q104 42 158 124 T260 76" stroke="#38BDF8" strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M74 176 Q146 112 246 158" stroke="#A3E635" strokeWidth="6" strokeLinecap="round" fill="none" />
            <circle cx="242" cy="56" r="10" fill="#FB7185" />
            <circle cx="212" cy="56" r="10" fill="#FBBF24" />
          </>
        );

      case 'mandala-coloring':
        return (
          <>
            <rect width="320" height="240" fill="#16142A" />
            <circle cx="160" cy="120" r="82" fill="none" stroke="#A78BFA" strokeWidth="4" opacity="0.55" />
            <circle cx="160" cy="120" r="56" fill="none" stroke="#38BDF8" strokeWidth="4" opacity="0.75" />
            <circle cx="160" cy="120" r="28" fill="#FBBF24" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <circle
                key={deg}
                cx={160 + Math.cos((deg * Math.PI) / 180) * 66}
                cy={120 + Math.sin((deg * Math.PI) / 180) * 66}
                r="12"
                fill={deg % 90 === 0 ? '#A3E635' : '#FB7185'}
              />
            ))}
          </>
        );

      case 'color-by-number':
        return (
          <>
            <rect width="320" height="240" fill="#111A2B" />
            {[
              { x: 52, y: 34, w: 102, h: 82, c: '#38BDF8', n: '1' },
              { x: 164, y: 34, w: 102, h: 82, c: '#A3E635', n: '2' },
              { x: 52, y: 126, w: 102, h: 82, c: '#FBBF24', n: '3' },
              { x: 164, y: 126, w: 102, h: 82, c: '#FB7185', n: '4' },
            ].map((b) => (
              <g key={b.n}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="12" fill={b.c} />
                <text x={b.x + b.w / 2} y={b.y + 52} textAnchor="middle" fill="#0B1120" fontSize="30" fontFamily="monospace" fontWeight="900">{b.n}</text>
              </g>
            ))}
          </>
        );

      case 'zen-sand-garden':
        return (
          <>
            <rect width="320" height="240" fill="#1F1C16" />
            {[36, 62, 88, 114, 140, 166, 192].map((y) => (
              <path key={y} d={`M20 ${y} Q96 ${y - 12} 160 ${y} T300 ${y}`} stroke="#6B6251" strokeWidth="3.5" fill="none" />
            ))}
            <ellipse cx="122" cy="116" rx="28" ry="22" fill="#475569" stroke="#94A3B8" strokeWidth="2.5" />
            <ellipse cx="212" cy="144" rx="20" ry="15" fill="#64748B" />
          </>
        );

      case 'bubble-wrap-pop':
        return (
          <>
            <rect width="320" height="240" fill="#0F1F2E" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const popped = (r === 1 && c === 1) || (r === 0 && c === 3);
                return (
                  <g key={`${r}-${c}`} transform={`translate(${64 + c * 64}, ${56 + r * 64})`}>
                    <circle r="24" fill={popped ? '#16283B' : '#38BDF8'} opacity={popped ? 0.5 : 0.85} stroke="#BAE6FD" strokeWidth="2.5" />
                    {!popped && <circle cx="-7" cy="-7" r="6" fill="#FFFFFF" opacity="0.55" />}
                  </g>
                );
              })
            )}
          </>
        );

      case 'breathing-rhythm':
        return (
          <>
            <rect width="320" height="240" fill="#0E1F28" />
            <circle cx="160" cy="114" r="78" fill="#2DD4BF" opacity="0.14" />
            <circle cx="160" cy="114" r="56" fill="#2DD4BF" opacity="0.28" />
            <circle cx="160" cy="114" r="34" fill="#2DD4BF" opacity="0.85" />
            <text x="160" y="216" textAnchor="middle" fill="#99F6E4" fontSize="15" fontFamily="monospace" fontWeight="800">INHALE · 4 SEC</text>
          </>
        );

      case 'kaleidoscope-flow':
        return (
          <>
            <rect width="320" height="240" fill="#131026" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <polygon
                key={deg}
                points="160,120 198,46 122,46"
                fill={deg % 120 === 0 ? '#A78BFA' : '#38BDF8'}
                opacity="0.65"
                transform={`rotate(${deg} 160 120)`}
              />
            ))}
            <circle cx="160" cy="120" r="18" fill="#A3E635" />
          </>
        );

      case 'retro-pong':
        return (
          <>
            <rect width="320" height="240" fill="#0B1322" />
            <line x1="160" y1="18" x2="160" y2="222" stroke="#334155" strokeWidth="4" strokeDasharray="10 10" />
            <rect x="28" y="54" width="16" height="76" rx="4" fill="#A3E635" />
            <rect x="276" y="106" width="16" height="76" rx="4" fill="#38BDF8" />
            <rect x="150" y="108" width="18" height="18" rx="3" fill="#F8FAFC" />
          </>
        );

      case 'simon-says-retro':
        return (
          <>
            <rect width="320" height="240" fill="#0D1424" />
            <rect x="64" y="34" width="88" height="80" rx="14" fill="#A3E635" />
            <rect x="168" y="34" width="88" height="80" rx="14" fill="#FB7185" />
            <rect x="64" y="128" width="88" height="80" rx="14" fill="#FBBF24" />
            <rect x="168" y="128" width="88" height="80" rx="14" fill="#38BDF8" />
            <circle cx="160" cy="120" r="24" fill="#0D1424" stroke="#F8FAFC" strokeWidth="3" />
          </>
        );

      case 'gem-match-3':
        return (
          <>
            <rect width="320" height="240" fill="#15142C" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const cols = ['#FB7185', '#38BDF8', '#A3E635', '#FBBF24'];
                const fill = r === 1 ? '#38BDF8' : cols[(r + c) % 4];
                return (
                  <polygon
                    key={`${r}-${c}`}
                    points={`${74 + c * 56},${42 + r * 62} ${94 + c * 56},${62 + r * 62} ${74 + c * 56},${82 + r * 62} ${54 + c * 56},${62 + r * 62}`}
                    fill={fill}
                    stroke="#F8FAFC"
                    strokeWidth="2"
                  />
                );
              })
            )}
          </>
        );

      case 'tile-mahjong-pair':
        return (
          <>
            <rect width="320" height="240" fill="#13221D" />
            {[
              { x: 64, y: 52, ch: '中', col: '#EF4444' },
              { x: 132, y: 40, ch: '發', col: '#16A34A' },
              { x: 200, y: 52, ch: '中', col: '#EF4444' },
            ].map((t, i) => (
              <g key={i} transform={`translate(${t.x}, ${t.y})`}>
                <rect x="5" y="6" width="60" height="128" rx="10" fill="#0A1411" />
                <rect width="60" height="128" rx="10" fill="#FEFCE8" stroke="#CBD5E1" strokeWidth="2.5" />
                <text x="30" y="78" textAnchor="middle" fill={t.col} fontSize="34" fontWeight="900">{t.ch}</text>
              </g>
            ))}
          </>
        );

      case 'color-link-dots':
        return (
          <>
            <rect width="320" height="240" fill="#0F172A" />
            <path d="M74 64 H160 V176 H246" stroke="#A3E635" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M74 176 V120 H246 V64" stroke="#38BDF8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.85" />
            <circle cx="74" cy="64" r="16" fill="#A3E635" />
            <circle cx="246" cy="176" r="16" fill="#A3E635" />
            <circle cx="74" cy="176" r="16" fill="#38BDF8" />
            <circle cx="246" cy="64" r="16" fill="#38BDF8" />
          </>
        );

      case 'dino-dash-runner':
        return (
          <>
            <rect width="320" height="240" fill="#111929" />
            <rect x="0" y="182" width="320" height="10" fill="#475569" />
            <rect x="58" y="114" width="42" height="44" rx="10" fill="#A3E635" />
            <rect x="80" y="102" width="28" height="24" rx="6" fill="#A3E635" />
            <circle cx="98" cy="112" r="3" fill="#0B1120" />
            <rect x="172" y="138" width="22" height="44" rx="6" fill="#22C55E" />
            <rect x="236" y="122" width="24" height="60" rx="6" fill="#22C55E" />
          </>
        );

      case 'neon-jump-platform':
        return (
          <>
            <rect width="320" height="240" fill="#0C1024" />
            <rect x="34" y="184" width="84" height="12" rx="6" fill="#38BDF8" />
            <rect x="134" y="140" width="84" height="12" rx="6" fill="#A78BFA" />
            <rect x="210" y="92" width="84" height="12" rx="6" fill="#A3E635" />
            <rect x="158" y="98" width="34" height="34" rx="8" fill="#FBBF24" />
            <path d="M84 166 Q128 92 162 104" stroke="#38BDF8" strokeWidth="3.5" strokeDasharray="6 5" fill="none" />
          </>
        );

      case 'flappy-glider':
        return (
          <>
            <rect width="320" height="240" fill="#0E2235" />
            <rect x="194" y="0" width="44" height="82" rx="6" fill="#22C55E" />
            <rect x="194" y="154" width="44" height="86" rx="6" fill="#22C55E" />
            <circle cx="104" cy="116" r="22" fill="#FBBF24" />
            <polygon points="122,112 140,120 122,126" fill="#F97316" />
            <circle cx="112" cy="110" r="4" fill="#0B1120" />
          </>
        );

      case 'gravity-flip-run':
        return (
          <>
            <rect width="320" height="240" fill="#12122A" />
            <rect x="0" y="34" width="320" height="10" fill="#A78BFA" />
            <rect x="0" y="196" width="320" height="10" fill="#38BDF8" />
            <rect x="74" y="44" width="34" height="34" rx="8" fill="#A3E635" />
            <path d="M91 86 L91 184" stroke="#A3E635" strokeWidth="4" strokeDasharray="7 6" />
            <polygon points="214,196 232,162 250,196" fill="#FB7185" />
            <polygon points="158,44 176,78 194,44" fill="#FB7185" />
          </>
        );

      case 'sumo-tap-battle':
        return (
          <>
            <rect width="320" height="240" fill="#1A1525" />
            <circle cx="160" cy="126" r="88" fill="none" stroke="#FBBF24" strokeWidth="4" strokeDasharray="8 6" />
            <circle cx="116" cy="126" r="40" fill="#A3E635" />
            <text x="116" y="136" textAnchor="middle" fill="#0D1321" fontSize="26" fontWeight="900">P1</text>
            <circle cx="204" cy="126" r="40" fill="#FB7185" />
            <text x="204" y="136" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">P2</text>
            <text x="160" y="32" textAnchor="middle" fill="#FBBF24" fontSize="15" fontFamily="monospace" fontWeight="900">SUMO RING · 2P</text>
          </>
        );

      case 'quick-draw-duel':
        return (
          <>
            <rect width="320" height="240" fill="#1F1612" />
            <line x1="160" y1="24" x2="160" y2="216" stroke="#FBBF24" strokeWidth="3" strokeDasharray="8 8" />
            <polygon points="168,52 132,124 162,124 148,188 192,112 162,112" fill="#FBBF24" />
            <text x="74" y="134" textAnchor="middle" fill="#A3E635" fontSize="28" fontFamily="monospace" fontWeight="900">P1</text>
            <text x="246" y="134" textAnchor="middle" fill="#38BDF8" fontSize="28" fontFamily="monospace" fontWeight="900">P2</text>
          </>
        );

      case 'dots-and-boxes':
        return (
          <>
            <rect width="320" height="240" fill="#10182B" />
            <rect x="86" y="54" width="74" height="66" fill="#A3E635" opacity="0.25" />
            <rect x="160" y="120" width="74" height="66" fill="#38BDF8" opacity="0.25" />
            <path d="M86 54 H160 V120 H86 Z" stroke="#A3E635" strokeWidth="5" fill="none" />
            <path d="M160 120 H234 V186 H160 Z" stroke="#38BDF8" strokeWidth="5" fill="none" />
            {[86, 160, 234].map((x) =>
              [54, 120, 186].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#F8FAFC" />
              ))
            )}
          </>
        );

      case 'mancala-classic':
        return (
          <>
            <rect width="320" height="240" fill="#1D1610" />
            <rect x="24" y="56" width="272" height="128" rx="28" fill="#4B3621" stroke="#D97706" strokeWidth="3" />
            <rect x="38" y="74" width="32" height="92" rx="16" fill="#2A1D12" />
            <rect x="250" y="74" width="32" height="92" rx="16" fill="#2A1D12" />
            {[94, 138, 182, 226].map((x, idx) => (
              <g key={x}>
                <circle cx={x} cy="96" r="16" fill="#2A1D12" />
                <circle cx={x} cy="96" r="6" fill={idx % 2 === 0 ? '#38BDF8' : '#A3E635'} />
                <circle cx={x} cy="144" r="16" fill="#2A1D12" />
                <circle cx={x} cy="144" r="6" fill={idx % 2 === 0 ? '#FB7185' : '#FBBF24'} />
              </g>
            ))}
          </>
        );

      default:
        return (
          <>
            <rect width="320" height="240" fill="#0E1729" />
            <circle cx="160" cy="120" r="64" fill="#182640" stroke="#A3E635" strokeWidth="3" />
            <polygon points="148,94 188,120 148,146" fill="#A3E635" />
          </>
        );
    }
  };

  return (
    <div className={`relative w-full overflow-hidden bg-[#0E1627] ${className ?? 'aspect-[4/3]'}`}>
      <svg
        viewBox="0 0 320 240"
        preserveAspectRatio={className ? 'xMidYMid slice' : 'xMidYMid meet'}
        className="h-full w-full transition-transform duration-200 ease-out group-hover:scale-[1.04]"
        role="img"
        aria-label={`${name} game preview`}
      >
        {renderScene()}
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#090F1D]/45 to-transparent"
      />
    </div>
  );
};
