import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';

const SPARKLE_PATH = 'M12 1c.8 5.2 2.8 9.2 11 11-8.2 1.8-10.2 5.8-11 11-.8-5.2-2.8-9.2-11-11C9.2 10.2 11.2 6.2 12 1z';
const BLOB_PATH =
  'M44,-58C58,-48,69,-32,72,-14C75,4,70,24,58,40C46,56,27,68,5,72C-17,76,-41,72,-55,58C-69,44,-73,20,-69,-1C-65,-22,-53,-42,-37,-53C-21,-64,-1,-66,15,-65C31,-64,30,-68,44,-58Z';

/** A four-point sparkle, positioned absolutely inside a relative parent. */
export const Sparkle: React.FC<{ style: React.CSSProperties; size?: number; color?: string; delay?: string; className?: string }> = ({
  style,
  size = 24,
  color = '#ffd84d',
  delay = '0s',
  className,
}) => (
  <svg className={`sparkle ${className || ''}`} style={{ width: size, height: size, animationDelay: delay, ...style }} viewBox="0 0 24 24" aria-hidden="true">
    <path d={SPARKLE_PATH} fill={color} stroke="#1a1a2e" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

/** An organic outlined blob, for the playful backdrops behind the coach. */
export const Blob: React.FC<{ style: React.CSSProperties; size: number; color: string; rotate?: number; className?: string }> = ({
  style,
  size,
  color,
  rotate = 0,
  className,
}) => (
  <svg className={`blob ${className || ''}`} style={{ width: size, height: size, transform: `rotate(${rotate}deg)`, ...style }} viewBox="0 0 200 200" aria-hidden="true">
    <path d={BLOB_PATH} transform="translate(100 100)" fill={color} stroke="#1a1a2e" strokeWidth="3" />
  </svg>
);

/** The user's profile photo: their initial on a colour. Separate from the coach. */
export const ProfilePhoto: React.FC<{ name: string; color: string; size?: number; online?: boolean; className?: string }> = ({
  name,
  color,
  size = 44,
  online,
  className,
}) => (
  <span
    className={`ph ${className || ''}`}
    style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.42) }}
    aria-hidden="true"
  >
    {(name.trim()[0] || '?').toUpperCase()}
    {online && <span className="dot" />}
  </span>
);

export const Switch: React.FC<{ on: boolean; onChange: (on: boolean) => void; label: string }> = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)}>
    <i />
  </button>
);

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: NoInfer<T>) => void;
  options: { id: NoInfer<T>; label: React.ReactNode }[];
  label: string;
  className?: string;
}) {
  return (
    <div className={`tabs ${className || ''}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          className={`tab ${value === o.id ? 'on' : ''}`}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** "← Practise" style back link above a page title. */
export const BackLink: React.FC<{ href: string; label: string }> = ({ href, label }) => (
  <a href={href} className="inline-flex items-center gap-2 t-label hover:underline" style={{ minHeight: 32 }}>
    <ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true" />
    {label}
  </a>
);

export const PageTitle: React.FC<{ title: string; subtitle?: React.ReactNode; right?: React.ReactNode }> = ({ title, subtitle, right }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex flex-col gap-1 min-w-0">
      <h1 className="t-dlg">{title}</h1>
      {subtitle && <p className="t-b muted">{subtitle}</p>}
    </div>
    {right}
  </div>
);

/** A bar waveform. `played` (0..1) colours the bars already played. */
export const Waveform: React.FC<{
  peaks: number[];
  played?: number;
  height?: number;
  onSeek?: (fraction: number) => void;
  label?: string;
}> = ({ peaks, played = 0, height = 56, onSeek, label }) => {
  const bars = peaks.length ? peaks : Array.from({ length: 48 }, () => 0.15);
  const content = bars.map((p, i) => (
    <i key={i} className={i / bars.length < played ? 'p' : ''} style={{ height: `${Math.max(10, Math.min(100, p * 100))}%` }} />
  ));
  if (!onSeek) {
    return (
      <div className="wv overflow-hidden" style={{ height }} aria-hidden="true">
        {content}
      </div>
    );
  }
  return (
    <div
      className="wv overflow-hidden cursor-pointer flex-1 min-w-0"
      style={{ height }}
      role="slider"
      tabIndex={0}
      aria-label={label || 'Seek'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(played * 100)}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = document.documentElement.dir === 'rtl' ? r.right - e.clientX : e.clientX - r.left;
        onSeek(Math.min(1, Math.max(0, x / r.width)));
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeek(Math.min(1, played + 0.05));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, played - 0.05));
      }}
    >
      {content}
    </div>
  );
};

/** A centred dialog with a scrim; Escape and the scrim close it. */
export const Modal: React.FC<{ open: boolean; onClose: () => void; labelledBy: string; children: React.ReactNode; className?: string }> = ({
  open,
  onClose,
  labelledBy,
  children,
  className,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('button, a, input, textarea');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim fade-in" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className={`modal pop-in ${className || ''}`}>
        {children}
      </div>
    </>
  );
};

/** A bottom sheet for phones. */
export const Sheet: React.FC<{ open: boolean; onClose: () => void; labelledBy: string; children: React.ReactNode }> = ({
  open,
  onClose,
  labelledBy,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim fade-in" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-labelledby={labelledBy} className="sheet sheet-in">
        <button type="button" onClick={onClose} className="block mx-auto mb-1 p-2" aria-label="Close">
          <span className="grab" style={{ margin: 0 }} />
        </button>
        {children}
      </div>
    </>
  );
};

export const CloseButton: React.FC<{ onClick?: () => void; href?: string; label?: string }> = ({ onClick, href, label = 'Close' }) =>
  href ? (
    <a href={href} className="btn btn-icon" aria-label={label}>
      <X size={22} strokeWidth={2.4} aria-hidden="true" />
    </a>
  ) : (
    <button type="button" onClick={onClick} className="btn btn-icon" aria-label={label}>
      <X size={22} strokeWidth={2.4} aria-hidden="true" />
    </button>
  );

/** Formats seconds as m:ss or mm:ss. */
export const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const durationLabel = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`;
};

/** Whether a media query matches, updated live. */
export const useMedia = (query: string) => {
  const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
};
