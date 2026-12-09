import React from 'react';

/** The WillFlow mark: a coral speech tile with a sound wave and a sparkle. */
export const LogoMark: React.FC<{ size?: number; decorative?: boolean }> = ({ size = 40, decorative }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'WillFlow'}
    aria-hidden={decorative ? true : undefined}
    style={{ flex: 'none' }}
  >
    <rect x="2" y="2" width="36" height="36" rx="12" fill="#f26b4b" stroke="#1a1a2e" strokeWidth="2.5" />
    <path d="M12 17v6M18 12v16M24 15v10M30 18v4" stroke="#1a1a2e" strokeWidth="3.4" strokeLinecap="round" />
    <path
      d="M32 3c.4 2.6 1.4 4.4 5 5.2-3.6.8-4.6 2.6-5 5.2-.4-2.6-1.4-4.4-5-5.2 3.6-.8 4.6-2.6 5-5.2z"
      fill="#ffd84d"
      stroke="#1a1a2e"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const Logo: React.FC<{ size?: number; textSize?: number }> = ({ size = 40, textSize = 24 }) => (
  <span className="inline-flex items-center gap-2">
    <LogoMark size={size} decorative />
    <span className="wm" style={{ fontSize: textSize, lineHeight: 1 }}>
      Will<b>Flow</b>
    </span>
  </span>
);
