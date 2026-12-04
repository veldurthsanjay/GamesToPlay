import React from 'react';
import { PLAYER_AVATAR_PRESETS } from '../../lib/design/theme-tokens';

interface PlayerAvatarProps {
  avatarId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId = 'bolt',
  size = 'sm',
  className = '',
}) => {
  const preset =
    PLAYER_AVATAR_PRESETS.find((p) => p.id === avatarId) || PLAYER_AVATAR_PRESETS[0];

  const renderShape = () => {
    switch (preset.shape) {
      case 'bolt':
        return <polygon points="18,4 9,18 16,18 14,28 24,14 17,14" fill={preset.fg} />;
      case 'controller':
        return (
          <g fill={preset.fg}>
            <rect x="6" y="11" width="20" height="11" rx="5" />
            <rect x="10" y="15" width="4" height="1.8" rx="0.8" fill={preset.bg} />
            <rect x="11.1" y="13.9" width="1.8" height="4" rx="0.8" fill={preset.bg} />
            <circle cx="20.5" cy="15.2" r="1.3" fill={preset.bg} />
            <circle cx="22.8" cy="17.5" r="1.3" fill={preset.bg} />
          </g>
        );
      case 'star':
        return (
          <polygon
            points="16,5 19.2,12 27,13 21.3,18.2 22.8,26 16,22.2 9.2,26 10.7,18.2 5,13 12.8,12"
            fill={preset.fg}
          />
        );
      case 'knight':
        return (
          <path
            d="M11 25h11v-2.5H11V25zm1.5-4.5h8.5l-1-6.5c.8-1 1.5-2.6 1.2-4.5-.3-1.7-2-3.5-4.8-3.5l-1.4 1.5-3.8 2.7 1.3 2.5 3.1-1.3c-.6 1.9-3.6 3.9-3.1 9.1z"
            fill={preset.fg}
          />
        );
      case 'rocket':
        return (
          <g fill={preset.fg}>
            <path d="M16 5c4 3 5.5 7.5 5 13l-5 3-5-3c-.5-5.5 1-10 5-13z" />
            <circle cx="16" cy="13.5" r="2.2" fill={preset.bg} />
            <path d="M11 17l-3 4h4l-1-4zm10 0l3 4h-4l1-4z" opacity="0.85" />
          </g>
        );
      case 'prism':
        return (
          <g fill="none" stroke={preset.fg} strokeWidth="2.2" strokeLinejoin="round">
            <polygon points="16,6 26,23 6,23" fill={preset.fg} fillOpacity="0.22" />
            <line x1="16" y1="6" x2="16" y2="23" />
          </g>
        );
      case 'target':
        return (
          <g fill="none" stroke={preset.fg} strokeWidth="2.2">
            <circle cx="16" cy="16" r="9.5" />
            <circle cx="16" cy="16" r="5" />
            <circle cx="16" cy="16" r="2" fill={preset.fg} />
          </g>
        );
      case 'crown':
        return (
          <path
            d="M6 22l2-11 5 4.5L16 8l3 7.5 5-4.5 2 11H6zm1 3h18v-2H7v2z"
            fill={preset.fg}
          />
        );
      default:
        return <circle cx="16" cy="16" r="8" fill={preset.fg} />;
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-strong)] ${SIZE_MAP[size]} ${className}`}
      style={{ backgroundColor: preset.bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-full w-full">
        {renderShape()}
      </svg>
    </span>
  );
};
