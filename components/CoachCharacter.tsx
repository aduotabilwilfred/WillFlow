import React, { useEffect, useMemo, useRef } from 'react';
import { AvatarConfig, ConnectionStatus } from '../types';

/**
 * The coach as seen during a live session.
 *
 * Built from the same AvatarConfig as the small Avatar (skin, hair, clothing,
 * accessory), but drawn larger and animated from the live audio levels:
 *  - speaking: lip-sync from the coach's output volume, small head bob, blue voice ring
 *  - listening: leans in, brows up, gentle nods, orange ring that follows the user's voice
 *  - idle: breathing, blinking, eyes drifting
 *  - connecting: sleepy eyes, dashed ring turning
 *  - breathing exercise: eyes closed, shoulders rise and fall with the phase
 * The user's detected emotion shifts the expression (softer and empathetic when
 * they are nervous, brighter when confident).
 *
 * Animation runs in one requestAnimationFrame loop that writes SVG attributes
 * directly, so the transcript and the rest of the session never re-render per frame.
 */

export type BreathPhase = 'IN' | 'HOLD' | 'OUT' | 'END';

interface CoachCharacterProps {
  config: AvatarConfig;
  /** Read every frame; values are RMS levels, roughly 0 to 0.3. */
  getLevels: () => { input: number; output: number };
  status: ConnectionStatus;
  breathPhase: BreathPhase;
  /** The user's detected emotion, e.g. "Nervous", "Confident". */
  emotion?: string;
  className?: string;
}

const PALETTE = {
  blue: '#064f6e',
  orange: '#f99d1b',
  paper: '#f5ecc2',
  paperLight: '#fffdf3',
  ink: '#0d2530',
  line: '#e3d49b',
};

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Darken (amount < 0) or lighten (amount > 0) a #rrggbb colour. */
const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

const EMPATHETIC = new Set(['nervous', 'hesitant', 'frustrated', 'anxious', 'sad', 'confused']);
const BRIGHT = new Set(['confident', 'excited', 'happy', 'proud']);

/** Mouth as one closed shape: flat-ish top lip, curved bottom lip. */
const mouthPath = (open: number, smile: number) => {
  const w = 15 - open * 4;
  const top = -open * 3 - smile * 0.4;
  const bottom = smile + open * 15;
  return `M ${-w} 0 Q 0 ${top} ${w} 0 Q 0 ${bottom} ${-w} 0 Z`;
};

// Hair shapes, drawn for a head spanning x 74–166, y 48–162.
const HAIR_BACK: Partial<Record<AvatarConfig['hairStyle'], string>> = {
  long: 'M 66 100 C 60 52 92 34 120 34 C 148 34 180 52 174 100 C 176 150 186 190 178 214 L 62 214 C 54 190 64 150 66 100 Z',
  curly: 'M 62 112 C 48 70 72 30 120 30 C 168 30 192 70 178 112 C 184 142 172 164 160 170 L 80 170 C 68 164 56 142 62 112 Z',
};
const HAIR_FRONT: Partial<Record<AvatarConfig['hairStyle'], string>> = {
  short: 'M 72 104 C 66 58 92 38 122 40 C 152 40 174 58 168 104 C 163 86 158 74 148 66 C 132 76 104 74 88 64 C 80 74 76 88 72 104 Z',
  long: 'M 72 108 C 66 60 94 40 122 40 C 150 40 174 60 168 108 C 160 82 146 66 126 62 C 104 64 86 78 72 108 Z',
  bun: 'M 72 100 C 70 60 94 44 120 44 C 146 44 170 60 168 100 C 160 76 142 64 120 64 C 98 64 80 76 72 100 Z',
  spiky: 'M 70 102 L 73 64 L 86 74 L 92 44 L 106 64 L 120 36 L 134 64 L 148 44 L 154 74 L 167 64 L 170 102 C 160 80 140 70 120 70 C 100 70 80 80 70 102 Z',
};

const CoachCharacter: React.FC<CoachCharacterProps> = ({ config, getLevels, status, breathPhase, emotion, className = '' }) => {
  const isMale = config.gender === 'male';
  const skin = config.skinColor;
  const skinShadow = shade(skin, -0.18);
  const hair = config.hairColor;
  const cloth = config.clothingColor;

  // Live values the animation loop reads without re-subscribing.
  const live = useRef({ status, breathPhase, emotion, getLevels });
  live.current = { status, breathPhase, emotion, getLevels };

  const headRef = useRef<SVGGElement>(null);
  const hairBackRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const eyeLRef = useRef<SVGGElement>(null);
  const eyeRRef = useRef<SVGGElement>(null);
  const pupilsRef = useRef<SVGGElement>(null);
  const browLRef = useRef<SVGPathElement>(null);
  const browRRef = useRef<SVGPathElement>(null);
  const mouthRef = useRef<SVGPathElement>(null);
  const mouthClipRef = useRef<SVGPathElement>(null);
  const teethRef = useRef<SVGRectElement>(null);
  const tongueRef = useRef<SVGEllipseElement>(null);
  const cheeksRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const waveRef = useRef<SVGCircleElement>(null);
  const spinnerRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const s = {
      out: 0,
      inp: 0,
      open: 0,
      lean: 0,
      brow: 0,
      worry: 0,
      smile: 5,
      lid: 1,
      breath: 0,
      gazeX: 0,
      gazeY: 0,
      targetX: 0,
      targetY: 0,
      nextGaze: 0,
      nextBlink: 0,
      blinkStart: -1,
    };
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { status: st, breathPhase: bp, emotion: emo, getLevels: levels } = live.current;
      const { input, output } = levels();

      // Smooth the audio: fast attack, slower release.
      const outTarget = clamp((output - 0.008) * 7);
      s.out = lerp(s.out, outTarget, outTarget > s.out ? 0.55 : 0.18);
      const inTarget = clamp((input - 0.035) * 6);
      s.inp = lerp(s.inp, inTarget, inTarget > s.inp ? 0.35 : 0.06);

      const connecting = st === ConnectionStatus.CONNECTING;
      const breathing = bp !== 'END';
      const speaking = s.out > 0.06;
      const listening = !speaking && s.inp > 0.08;
      const mood = (emo || '').toLowerCase();
      const empathetic = EMPATHETIC.has(mood);
      const bright = BRIGHT.has(mood);

      // Mouth: lip-sync with a little syllable flutter so it never looks frozen.
      const flutter = speaking ? 0.78 + 0.22 * Math.sin(t * 19) * Math.sin(t * 7.3) : 1;
      s.open = lerp(s.open, breathing ? 0 : s.out * flutter, 0.5);
      const smileTarget = breathing ? 4 : empathetic ? 3 : bright ? 7.5 : listening ? 6.5 : 5;
      s.smile = lerp(s.smile, smileTarget, 0.08);

      // Brows: raised while listening, inner ends up when the user is struggling.
      s.brow = lerp(s.brow, listening ? -3 : speaking ? -s.open * 2.5 : bright ? -1.5 : 0, 0.12);
      s.worry = lerp(s.worry, empathetic && !breathing ? 1 : 0, 0.05);

      // Lean towards the user while they talk.
      s.lean = lerp(s.lean, listening ? 1 : 0, 0.06);

      // Breathing: idle rhythm, or follow the guided exercise.
      const breathTarget = breathing ? (bp === 'IN' || bp === 'HOLD' ? 1 : 0) : (Math.sin(t * 1.6) + 1) / 2 * 0.35;
      s.breath = lerp(s.breath, breathTarget, breathing ? 0.03 : 0.1);

      // Eyes: closed for the breathing exercise, sleepy while connecting, regular blinks otherwise.
      let lidTarget = breathing && bp !== 'OUT' ? 0.08 : connecting ? 0.45 : 1;
      if (!breathing) {
        if (s.nextBlink === 0) s.nextBlink = t + 1.5 + Math.random() * 3;
        if (t > s.nextBlink && s.blinkStart < 0) s.blinkStart = t;
        if (s.blinkStart >= 0) {
          const p = (t - s.blinkStart) / 0.16;
          if (p >= 1) {
            s.blinkStart = -1;
            s.nextBlink = t + (connecting ? 1.2 : 2.2) + Math.random() * 3.5;
          } else {
            lidTarget = Math.min(lidTarget, Math.abs(1 - 2 * p) * 0.9 + 0.1);
          }
        }
      }
      s.lid = s.blinkStart >= 0 ? lidTarget : lerp(s.lid, lidTarget, 0.2);

      // Gaze: drift when idle, hold eye contact while either side is talking.
      if (!reduceMotion && t > s.nextGaze) {
        const engaged = speaking || listening;
        s.targetX = engaged ? (Math.random() - 0.5) * 1.2 : (Math.random() - 0.5) * 5;
        s.targetY = engaged ? 0.6 : (Math.random() - 0.5) * 3;
        s.nextGaze = t + (engaged ? 0.6 : 1.4) + Math.random() * 1.8;
      }
      s.gazeX = lerp(s.gazeX, s.targetX, 0.15);
      s.gazeY = lerp(s.gazeY, s.targetY, 0.15);

      // ---- write to the SVG ----
      const motion = reduceMotion ? 0 : 1;
      const bob = motion * (Math.sin(t * 2.1) * 1.1 + Math.sin(t * 9) * s.open * 1.6 - s.breath * 2.5);
      const nod = motion * Math.sin(t * 3.2) * 1.6 * s.lean;
      const tilt = motion * (s.lean * 5 + nod);
      const headTransform = `translate(0 ${bob.toFixed(2)}) rotate(${tilt.toFixed(2)} 120 160)`;
      headRef.current?.setAttribute('transform', headTransform);
      hairBackRef.current?.setAttribute('transform', headTransform);
      bodyRef.current?.setAttribute('transform', `translate(0 ${(-s.breath * 4 * (motion || 0.5)).toFixed(2)})`);

      const lid = s.lid.toFixed(3);
      eyeLRef.current?.setAttribute('transform', `translate(98 108) scale(1 ${lid}) translate(-98 -108)`);
      eyeRRef.current?.setAttribute('transform', `translate(142 108) scale(1 ${lid}) translate(-142 -108)`);
      pupilsRef.current?.setAttribute('transform', `translate(${s.gazeX.toFixed(2)} ${s.gazeY.toFixed(2)})`);

      const by = s.brow.toFixed(2);
      const w = (s.worry * 9).toFixed(2);
      browLRef.current?.setAttribute('transform', `translate(0 ${by}) rotate(${w} 106 92)`);
      browRRef.current?.setAttribute('transform', `translate(0 ${by}) rotate(-${w} 134 92)`);

      const d = mouthPath(s.open, s.smile);
      mouthRef.current?.setAttribute('d', d);
      mouthClipRef.current?.setAttribute('d', d);
      teethRef.current?.setAttribute('opacity', clamp((s.open - 0.15) * 3).toFixed(2));
      tongueRef.current?.setAttribute('opacity', clamp((s.open - 0.3) * 2).toFixed(2));
      cheeksRef.current?.setAttribute('opacity', (0.22 + (bright ? 0.15 : 0) + s.open * 0.1).toFixed(2));

      // Voice ring: orange follows the user, blue follows the coach.
      const ring = ringRef.current;
      const wave = waveRef.current;
      if (ring && wave) {
        const level = speaking ? s.out : listening ? s.inp : 0;
        const colour = speaking ? PALETTE.blue : listening ? PALETTE.orange : PALETTE.line;
        ring.setAttribute('stroke', breathing ? PALETTE.blue : colour);
        ring.setAttribute('stroke-width', (breathing ? 4 + s.breath * 4 : 4 + level * 5).toFixed(2));
        wave.setAttribute('stroke', colour);
        wave.setAttribute('r', (114 + (breathing ? s.breath * 10 : level * 12)).toFixed(2));
        wave.setAttribute('opacity', (breathing ? 0.35 : level * 0.6).toFixed(2));
      }
      if (spinnerRef.current) {
        spinnerRef.current.setAttribute('opacity', connecting ? '1' : '0');
        spinnerRef.current.setAttribute('transform', `rotate(${((t * 90) % 360).toFixed(1)} 120 120)`);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Static artwork; only rebuilt when the avatar configuration changes.
  const art = useMemo(() => {
    const curls = config.hairStyle === 'curly'
      ? Array.from({ length: 7 }, (_, i) => <circle key={i} cx={84 + i * 12} cy={56 + Math.abs(3 - i) * 3} r={12} fill={hair} />)
      : null;

    const face = isMale
      ? 'M 74 96 C 74 60 94 48 120 48 C 146 48 166 60 166 96 L 166 118 C 166 146 146 162 120 162 C 94 162 74 146 74 118 Z'
      : 'M 74 100 C 74 62 94 48 120 48 C 146 48 166 62 166 100 C 166 140 146 162 120 162 C 94 162 74 140 74 100 Z';

    return { curls, face };
  }, [config.hairStyle, hair, isMale]);

  return (
    <div className={`relative ${className}`}>
      <svg viewBox="-12 -12 264 264" className="w-full h-full overflow-visible" role="img" aria-label="Your coach">
        <defs>
          <clipPath id="coach-stage">
            <circle cx="120" cy="120" r="110" />
          </clipPath>
          <clipPath id="coach-mouth">
            <path ref={mouthClipRef} d={mouthPath(0, 5)} />
          </clipPath>
          <radialGradient id="coach-light" cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor={PALETTE.paperLight} />
            <stop offset="1" stopColor={PALETTE.paper} />
          </radialGradient>
        </defs>

        {/* Voice waves and ring */}
        <circle ref={waveRef} cx="120" cy="120" r="114" fill="none" strokeWidth="3" opacity="0" />
        <circle cx="120" cy="120" r="110" fill="url(#coach-light)" />
        <circle ref={ringRef} cx="120" cy="120" r="112" fill="none" stroke={PALETTE.line} strokeWidth="4" />
        <circle
          ref={spinnerRef}
          cx="120" cy="120" r="112"
          fill="none" stroke={PALETTE.blue} strokeWidth="4" strokeLinecap="round"
          strokeDasharray="40 664" opacity="0"
        />

        <g clipPath="url(#coach-stage)">
          <g transform="translate(120 128) scale(1.12) translate(-120 -120)">
          {/* Floor shadow */}
          <ellipse cx="120" cy="236" rx="96" ry="14" fill={PALETTE.ink} opacity="0.08" />

          {/* Hair that falls behind the shoulders moves with the head but sits behind the body */}
          <g ref={hairBackRef}>
            {HAIR_BACK[config.hairStyle] && <path d={HAIR_BACK[config.hairStyle]} fill={hair} />}
            {config.hairStyle === 'bun' && <circle cx="120" cy="34" r="20" fill={hair} />}
          </g>

          {/* Body */}
          <g ref={bodyRef}>
            <path d="M 26 252 C 30 206 68 188 120 188 C 172 188 210 206 214 252 Z" fill={cloth} />
            <path d="M 150 190 C 186 198 210 216 214 252 L 176 252 C 176 226 168 204 150 190 Z" fill="#000" opacity="0.12" />
            <path d="M 98 190 L 120 218 L 142 190 Z" fill={shade(cloth, -0.25)} />
            <path d="M 104 189 L 120 210 L 136 189 Z" fill={skin} />
          </g>

          {/* Head */}
          <g ref={headRef}>
            {/* Neck */}
            <rect x="105" y="146" width="30" height="50" rx="12" fill={skin} />
            <ellipse cx="120" cy="160" rx="17" ry="8" fill={skinShadow} opacity="0.7" />

            {/* Ears */}
            <ellipse cx="74" cy="112" rx="9" ry="13" fill={skin} />
            <ellipse cx="166" cy="112" rx="9" ry="13" fill={skin} />
            <ellipse cx="74" cy="113" rx="4" ry="7" fill={skinShadow} />
            <ellipse cx="166" cy="113" rx="4" ry="7" fill={skinShadow} />

            {/* Face with a soft shadow plane on the right */}
            <path d={art.face} fill={skin} />
            <path d="M 142 54 C 160 64 166 82 166 100 C 166 140 146 162 120 162 C 140 150 154 130 154 100 C 154 78 150 64 142 54 Z" fill="#000" opacity="0.06" />

            {/* Cheeks */}
            <g ref={cheeksRef} opacity="0.22">
              <ellipse cx="92" cy="130" rx="10" ry="6" fill="#ef6f5e" />
              <ellipse cx="148" cy="130" rx="10" ry="6" fill="#ef6f5e" />
            </g>

            {/* Eyes */}
            <g ref={pupilsRef}>
              <g ref={eyeLRef}>
                <ellipse cx="98" cy="108" rx="6" ry="7.5" fill={PALETTE.ink} />
                <circle cx="96" cy="105" r="2" fill="#fff" />
              </g>
              <g ref={eyeRRef}>
                <ellipse cx="142" cy="108" rx="6" ry="7.5" fill={PALETTE.ink} />
                <circle cx="140" cy="105" r="2" fill="#fff" />
              </g>
            </g>
            {!isMale && (
              <g stroke={PALETTE.ink} strokeWidth="2" strokeLinecap="round">
                <path d="M 91 104 L 87 101" />
                <path d="M 149 104 L 153 101" />
              </g>
            )}

            {/* Brows */}
            <g fill="none" stroke={config.hairStyle === 'bald' ? shade(skin, -0.45) : hair} strokeWidth="4.5" strokeLinecap="round">
              <path ref={browLRef} d="M 86 93 Q 96 86 108 91" />
              <path ref={browRRef} d="M 132 91 Q 144 86 154 93" />
            </g>

            {/* Nose */}
            <path d="M 121 112 Q 115 124 121 127" fill="none" stroke={skinShadow} strokeWidth="3" strokeLinecap="round" />

            {/* Mouth */}
            <g transform="translate(120 139)">
              <path ref={mouthRef} d={mouthPath(0, 5)} fill="#6b2a2a" />
              <g clipPath="url(#coach-mouth)">
                <rect ref={teethRef} x="-12" y="-4" width="24" height="5" rx="2" fill="#fff" opacity="0" />
                <ellipse ref={tongueRef} cx="0" cy="14" rx="8" ry="6" fill="#e0707a" opacity="0" />
              </g>
            </g>

            {/* Front hair */}
            {HAIR_FRONT[config.hairStyle] && <path d={HAIR_FRONT[config.hairStyle]} fill={hair} />}
            {art.curls}
            {config.hairStyle !== 'bald' && (
              <path d="M 98 52 Q 114 43 134 46" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.18" />
            )}

            {/* Accessories */}
            {config.accessory === 'glasses' && (
              <g fill="rgba(255,255,255,0.18)" stroke={PALETTE.ink} strokeWidth="3">
                <circle cx="98" cy="108" r="14" />
                <circle cx="142" cy="108" r="14" />
                <path d="M 112 106 Q 120 101 128 106" fill="none" />
                <path d="M 84 106 L 75 103" fill="none" />
                <path d="M 156 106 L 165 103" fill="none" />
              </g>
            )}
            {config.accessory === 'headset' && (
              <g>
                <path d="M 66 112 C 62 40 178 40 174 112" fill="none" stroke={PALETTE.ink} strokeWidth="6" strokeLinecap="round" />
                <rect x="58" y="98" width="16" height="28" rx="7" fill={PALETTE.blue} />
                <rect x="166" y="98" width="16" height="28" rx="7" fill={PALETTE.blue} />
                <path d="M 66 124 C 70 146 88 150 102 146" fill="none" stroke={PALETTE.ink} strokeWidth="3" strokeLinecap="round" />
                <circle cx="104" cy="146" r="4.5" fill={PALETTE.orange} />
              </g>
            )}
          </g>
          </g>
        </g>
      </svg>
    </div>
  );
};

export default CoachCharacter;
