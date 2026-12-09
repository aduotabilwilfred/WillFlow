import React, { useEffect, useId, useRef } from 'react';
import { AvatarConfig } from '../types';

/**
 * The coach, drawn in the WillFlow style: a round (or squircle) backdrop, ink
 * outlines, flat fills. One drawing serves every size, from the 44px avatar in
 * Profile to the stage in a live session.
 */

export type CoachMood = 'idle' | 'speaking' | 'listening' | 'sleepy' | 'closed' | 'sad';

const INK = '#1a1a2e';
const CHEEK = '#f4876a';

interface CoachArtProps {
  config: AvatarConfig;
  mood?: CoachMood;
  size?: number | string;
  shape?: 'circle' | 'squircle';
  /** Backdrop colour; defaults to the coach's own. */
  background?: string;
  label?: string;
  className?: string;
  /** Live mode: the mouth and eyes are animated by CoachLive. */
  live?: {
    mouthOpen: React.Ref<SVGGElement>;
    mouthSmile: React.Ref<SVGPathElement>;
    eyes: React.Ref<SVGGElement>;
  };
}

const Hair: React.FC<{ style: AvatarConfig['hairStyle']; color: string; skin: string }> = ({ style, color, skin }) => {
  const stroke = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  switch (style) {
    case 'short':
      return <path d="M57 88 Q52 40 100 40 Q148 40 143 88 Q134 66 100 64 Q66 66 57 88Z" fill={color} {...stroke} />;
    case 'spiky':
      return (
        <path
          d="M56 84 L60 46 L76 62 L86 36 L100 58 L114 36 L124 62 L140 46 L144 84 Q134 66 100 64 Q66 66 56 84Z"
          fill={color}
          {...stroke}
        />
      );
    case 'long':
      return (
        <path
          d="M54 96 Q44 36 100 36 Q156 36 146 96 L150 150 L128 150 L130 90 Q112 70 100 68 Q88 70 70 90 L72 150 L50 150Z"
          fill={color}
          {...stroke}
        />
      );
    case 'bun':
      return (
        <>
          <circle cx="100" cy="32" r="15" fill={color} {...stroke} />
          <path d="M57 90 Q50 42 100 42 Q150 42 143 90 Q134 66 100 64 Q66 66 57 90Z" fill={color} {...stroke} />
        </>
      );
    case 'curly':
      return (
        <>
          {[
            [64, 66], [80, 52], [100, 47], [120, 52], [136, 66], [58, 84], [142, 84],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="16" fill={color} {...stroke} />
          ))}
          <circle cx="100" cy="90" r="40" fill={skin} />
          <circle cx="100" cy="96" r="38" fill={skin} />
        </>
      );
    default:
      return null;
  }
};

export const CoachArt: React.FC<CoachArtProps> = ({
  config,
  mood = 'idle',
  size = 200,
  shape = 'circle',
  background,
  label,
  className,
  live,
}) => {
  const clipId = useId().replace(/:/g, '');
  const skin = config.skinColor;
  const bg = background || config.backgroundColor;
  const closedEyes = mood === 'closed' || mood === 'sleepy';
  const bigEyes = mood === 'listening';
  const ariaLabel = label ?? `Coach character, ${mood === 'closed' ? 'breathing' : mood === 'sleepy' ? 'connecting' : mood}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role={label === '' ? undefined : 'img'}
      aria-label={label === '' ? undefined : ariaLabel}
      aria-hidden={label === '' ? true : undefined}
      className={className}
      style={{ display: 'block', flex: 'none' }}
    >
      <defs>
        <clipPath id={clipId}>
          {shape === 'circle' ? <circle cx="100" cy="100" r="94" /> : <rect x="6" y="6" width="188" height="188" rx="54" />}
        </clipPath>
      </defs>
      {shape === 'circle' ? (
        <circle cx="100" cy="100" r="96" fill={bg} stroke={INK} strokeWidth="5" />
      ) : (
        <rect x="4" y="4" width="192" height="192" rx="56" fill={bg} stroke={INK} strokeWidth="5" />
      )}
      <g clipPath={`url(#${clipId})`}>
        <path d="M22 200 Q24 146 100 146 Q176 146 178 200 Z" fill={config.clothingColor} stroke={INK} strokeWidth="4" />
        <rect x="88" y="118" width="24" height="32" rx="8" fill={skin} stroke={INK} strokeWidth="4" />
        <circle cx="100" cy="90" r="44" fill={skin} stroke={INK} strokeWidth="4" />
        <Hair style={config.hairStyle} color={config.hairColor} skin={skin} />
        <circle cx="72" cy="104" r="7" fill={CHEEK} opacity=".55" />
        <circle cx="128" cy="104" r="7" fill={CHEEK} opacity=".55" />

        {/* Eyes */}
        {closedEyes ? (
          <path
            d={mood === 'closed' ? 'M76 92 Q84 99 92 92 M108 92 Q116 99 124 92' : 'M76 94 Q84 98 92 94 M108 94 Q116 98 124 94'}
            fill="none"
            stroke={INK}
            strokeWidth="4"
            strokeLinecap="round"
          />
        ) : (
          <g ref={live?.eyes} style={{ transformOrigin: '100px 92px' }}>
            <circle cx="84" cy="92" r={bigEyes ? 7 : 6} fill={INK} />
            <circle cx="116" cy="92" r={bigEyes ? 7 : 6} fill={INK} />
            <circle cx="86" cy="89.5" r="2.2" fill="#fff" />
            <circle cx="118" cy="89.5" r="2.2" fill="#fff" />
          </g>
        )}
        {mood === 'listening' && (
          <path d="M74 76 Q84 70 94 76 M106 76 Q116 70 126 76" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        )}

        {/* Mouth */}
        {live ? (
          <>
            <path
              ref={live.mouthSmile}
              d={mood === 'listening' ? 'M91 112 Q100 120 109 112' : 'M88 110 Q100 121 112 110'}
              fill="none"
              stroke={INK}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <g ref={live.mouthOpen} opacity="0" style={{ transformOrigin: '100px 112px' }}>
              <ellipse cx="100" cy="116" rx="10" ry="8" fill={INK} />
              <ellipse cx="100" cy="120" rx="6" ry="3.5" fill={CHEEK} />
            </g>
          </>
        ) : mood === 'speaking' ? (
          <>
            <ellipse cx="100" cy="116" rx="10" ry="8" fill={INK} />
            <ellipse cx="100" cy="120" rx="6" ry="3.5" fill={CHEEK} />
          </>
        ) : mood === 'sad' ? (
          <path d="M89 118 Q100 110 111 118" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        ) : (
          <path
            d={mood === 'listening' ? 'M91 112 Q100 120 109 112' : 'M88 110 Q100 121 112 110'}
            fill="none"
            stroke={INK}
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}

        {/* Accessories */}
        {config.accessory === 'glasses' && (
          <>
            <circle cx="84" cy="92" r="13" fill="none" stroke={INK} strokeWidth="3.5" />
            <circle cx="116" cy="92" r="13" fill="none" stroke={INK} strokeWidth="3.5" />
            <path d="M97 92 H103" stroke={INK} strokeWidth="3.5" />
          </>
        )}
        {config.accessory === 'headset' && (
          <>
            <path d="M55 92 Q50 42 100 42 Q150 42 145 92" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <rect x="46" y="84" width="14" height="30" rx="7" fill="#ffd84d" stroke={INK} strokeWidth="3.5" />
            <rect x="140" y="84" width="14" height="30" rx="7" fill="#ffd84d" stroke={INK} strokeWidth="3.5" />
            <path d="M147 112 Q146 132 118 130" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle cx="114" cy="130" r="5" fill={INK} />
          </>
        )}
      </g>
    </svg>
  );
};

export type LiveCoachState = 'connecting' | 'speaking' | 'listening' | 'breathing' | 'error' | 'paused';

interface CoachLiveProps {
  config: AvatarConfig;
  state: LiveCoachState;
  /** Live audio levels, read every frame (0 to about 0.5). */
  getLevels: () => { input: number; output: number };
  size: number;
  background?: string;
  reduceMotion?: boolean;
}

/**
 * The coach on the live-session stage. The mouth follows the coach's voice,
 * the eyes blink, and a coral ring follows the user's voice while it is their turn.
 * Animation writes SVG attributes directly so the page never re-renders per frame.
 */
export const CoachLive: React.FC<CoachLiveProps> = ({ config, state, getLevels, size, background, reduceMotion }) => {
  const mouthOpen = useRef<SVGGElement>(null);
  const mouthSmile = useRef<SVGPathElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const voiceRing = useRef<HTMLDivElement>(null);
  const live = useRef({ state, getLevels, reduceMotion });
  live.current = { state, getLevels, reduceMotion };

  useEffect(() => {
    let raf = 0;
    let out = 0;
    let inp = 0;
    let nextBlink = performance.now() + 2000;
    let blinkStart = -1;
    const frame = (now: number) => {
      const { state: st, getLevels: levels, reduceMotion: still } = live.current;
      const { input, output } = levels();
      const outTarget = Math.min(1, Math.max(0, (output - 0.008) * 7));
      out += (outTarget - out) * (outTarget > out ? 0.55 : 0.18);
      const inTarget = Math.min(1, Math.max(0, (input - 0.03) * 6));
      inp += (inTarget - inp) * (inTarget > inp ? 0.35 : 0.08);

      const t = now / 1000;
      const flutter = out > 0.05 ? 0.75 + 0.25 * Math.sin(t * 19) * Math.sin(t * 7.3) : 1;
      const open = st === 'speaking' || out > 0.08 ? Math.max(0.25, out * flutter) : 0;
      if (mouthOpen.current) {
        mouthOpen.current.setAttribute('opacity', open > 0.02 ? '1' : '0');
        mouthOpen.current.style.transform = `scale(${(0.7 + open * 0.5).toFixed(3)}, ${(0.35 + open * 0.9).toFixed(3)})`;
      }
      if (mouthSmile.current) mouthSmile.current.setAttribute('opacity', open > 0.02 ? '0' : '1');

      if (eyes.current) {
        let lid = 1;
        if (!still) {
          if (now > nextBlink && blinkStart < 0) blinkStart = now;
          if (blinkStart >= 0) {
            const p = (now - blinkStart) / 160;
            if (p >= 1) {
              blinkStart = -1;
              nextBlink = now + 2200 + Math.random() * 3500;
            } else lid = Math.abs(1 - 2 * p) * 0.9 + 0.1;
          }
        }
        eyes.current.style.transform = `scaleY(${lid.toFixed(3)})`;
      }

      if (voiceRing.current) {
        const level = st === 'listening' ? inp : 0;
        voiceRing.current.style.transform = `scale(${(1 + (still ? 0 : level * 0.12)).toFixed(3)})`;
        voiceRing.current.style.opacity = st === 'listening' ? (0.55 + level * 0.45).toFixed(2) : '0';
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const mood: CoachMood =
    state === 'connecting' ? 'sleepy' : state === 'breathing' ? 'closed' : state === 'error' ? 'sad' : state === 'listening' ? 'listening' : 'idle';
  const animated = state === 'speaking' || state === 'listening' || state === 'paused';
  const ringSize = size + 44;

  return (
    <div className="relative flex items-center justify-center" style={{ width: ringSize + 60, height: ringSize + 60, maxWidth: '100%' }}>
      {/* Speaking: two soft ink rings. Listening: a coral ring that follows the user's voice. */}
      {state === 'speaking' && !reduceMotion && (
        <>
          <span className="halo pulse" style={{ width: ringSize, height: ringSize, border: '3px solid var(--outline)', opacity: 0.4 }} />
          <span
            className="halo pulse"
            style={{ width: ringSize + 30, height: ringSize + 30, border: '3px solid var(--outline)', opacity: 0.25, animationDelay: '1.1s' }}
          />
        </>
      )}
      {state === 'speaking' && (
        <span className="halo" style={{ width: ringSize - 10, height: ringSize - 10, border: '3px solid rgba(26,26,46,.55)' }} />
      )}
      {state === 'listening' && (
        <>
          <span className="halo" style={{ width: ringSize + 24, height: ringSize + 24, background: 'rgba(242,107,75,.14)' }} />
          <div
            ref={voiceRing}
            className="halo"
            style={{ width: ringSize, height: ringSize, border: '7px solid #f26b4b', transition: 'opacity .2s' }}
          />
        </>
      )}
      {state === 'connecting' && (
        <span
          className={`halo ${reduceMotion ? '' : 'spin'}`}
          style={{ width: ringSize - 6, height: ringSize - 6, border: '4px dashed #1a1a2e' }}
        />
      )}
      {state === 'error' && (
        <span className="halo" style={{ width: ringSize - 6, height: ringSize - 6, border: '3px dotted #1a1a2e' }} />
      )}
      <div className={state === 'speaking' && !reduceMotion ? 'bob' : undefined}>
        <CoachArt
          config={config}
          mood={mood}
          size={size}
          background={background}
          live={animated ? { mouthOpen, mouthSmile, eyes } : undefined}
          label={state === 'speaking' ? 'Your coach, speaking' : state === 'listening' ? 'Your coach, listening' : undefined}
        />
      </div>
    </div>
  );
};
