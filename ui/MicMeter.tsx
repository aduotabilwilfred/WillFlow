import React from 'react';
import { AlertCircle, Check, Info, Loader2 } from 'lucide-react';
import { litBars, MicState } from './useMic';

const HEIGHTS = [10, 16, 22, 28, 10, 16, 22, 28, 10, 16, 22, 28, 10, 16, 22, 28];

/** A row of pill bars that light up mint with the mic level. */
export const MicBars: React.FC<{ level: number; count?: number }> = ({ level, count = 14 }) => {
  const lit = litBars(level, count);
  return (
    <div className="flex items-end gap-1.5" style={{ height: 32 }} aria-hidden="true">
      {HEIGHTS.slice(0, count).map((h, i) => (
        <span
          key={i}
          className="block rounded-full border-2 border-outline transition-colors duration-100"
          style={{ width: 12, height: h, background: i < lit ? 'var(--mint)' : 'var(--surface)' }}
        />
      ))}
    </div>
  );
};

export const MicStatusBadge: React.FC<{ state: MicState; heard: boolean }> = ({ state, heard }) => {
  if (state === 'on' && heard)
    return (
      <span className="badge f-ok">
        <Check size={14} strokeWidth={2.6} aria-hidden="true" /> Mic working
      </span>
    );
  if (state === 'on')
    return (
      <span className="badge f-mint">
        <Loader2 size={14} className="spin" aria-hidden="true" /> Listening…
      </span>
    );
  if (state === 'asking')
    return (
      <span className="badge f-sunsoft">
        <Loader2 size={14} className="spin" aria-hidden="true" /> Waiting for permission
      </span>
    );
  if (state === 'denied' || state === 'unsupported')
    return (
      <span className="badge f-bad">
        <AlertCircle size={14} aria-hidden="true" /> {state === 'denied' ? 'Mic blocked' : 'No mic support'}
      </span>
    );
  return (
    <span className="badge f-sunsoft">
      <Info size={14} aria-hidden="true" /> Mic not tested yet
    </span>
  );
};
