import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Captions, Download, Pause, Play } from 'lucide-react';
import { TranscriptItem } from '../types';
import { Waveform, clock } from './primitives';

const BARS = 56;

/** Peaks for a waveform, decoded from an audio blob. */
const usePeaks = (blob?: Blob) => {
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    if (!blob) return;
    let live = true;
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    blob
      .arrayBuffer()
      .then((buf) => ctx.decodeAudioData(buf))
      .then((audio) => {
        const data = audio.getChannelData(0);
        const size = Math.floor(data.length / BARS) || 1;
        const out: number[] = [];
        for (let i = 0; i < BARS; i++) {
          let max = 0;
          for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 32) max = Math.max(max, Math.abs(data[j]));
          out.push(max);
        }
        const top = Math.max(...out, 0.01);
        if (live) setPeaks(out.map((v) => 0.15 + (v / top) * 0.85));
      })
      .catch(() => live && setPeaks([]))
      .finally(() => ctx.close().catch(() => {}));
    return () => {
      live = false;
    };
  }, [blob]);
  return peaks;
};

export const RecordingPlayer: React.FC<{ blob: Blob; transcript: TranscriptItem[]; cleanText: (t: string) => string }> = ({ blob, transcript, cleanText }) => {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const peaks = usePeaks(blob);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const items = transcript.filter((t) => cleanText(t.text));
  const t0 = items[0]?.timestamp || 0;
  let active = -1;
  if (playing || time > 0) {
    items.forEach((t, i) => {
      if ((t.timestamp - t0) / 1000 <= time) active = i;
    });
  }

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    if (el && listRef.current) listRef.current.scrollTo({ top: el.offsetTop - 40, behavior: 'smooth' });
  }, [active]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="t-hsm">Your recording</h2>
        <span className="badge f-sunsoft">
          <Captions size={14} aria-hidden="true" /> Transcript synced
        </span>
      </div>
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <Waveform
        peaks={peaks}
        played={duration ? time / duration : 0}
        label="Seek in recording"
        onSeek={(f) => {
          if (audioRef.current && duration) audioRef.current.currentTime = f * duration;
        }}
      />
      <div className="flex items-center gap-3">
        <span className="t-cap muted flex-1">
          {clock(time)} / {clock(duration)}
        </span>
        <button type="button" className="btn btn-p btn-icon" onClick={toggle} aria-label={playing ? 'Pause recording' : 'Play recording'}>
          {playing ? <Pause size={22} fill="currentColor" aria-hidden="true" /> : <Play size={22} fill="currentColor" aria-hidden="true" />}
        </button>
        <a className="btn btn-s btn-icon" href={url} download={`willflow-session-${new Date().toISOString().slice(0, 10)}.wav`} aria-label="Download recording">
          <Download size={20} aria-hidden="true" />
        </a>
      </div>
      {items.length > 0 && (playing || time > 0) && (
        <div ref={listRef} className="relative flex max-h-[300px] flex-col gap-3 overflow-y-auto rounded-[24px] border-[2.5px] border-outline well p-3">
          {items.map((t, i) => (
            <div
              key={t.id}
              data-active={i === active}
              className={`bub ${t.role === 'user' ? 'me' : 'ai'}`}
              style={i === active ? { outline: '3px solid var(--focus)', outlineOffset: 3 } : undefined}
            >
              {cleanText(t.text)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
