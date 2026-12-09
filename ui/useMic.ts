import { useCallback, useEffect, useRef, useState } from 'react';

export type MicState = 'idle' | 'asking' | 'on' | 'denied' | 'unsupported';

/**
 * A live microphone level for the "check your sound" meters. Opens the mic only
 * when `start` is called and releases it on `stop` or unmount.
 */
export const useMicLevel = () => {
  const [state, setState] = useState<MicState>('idle');
  const [level, setLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setLevel(0);
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unsupported');
      return false;
    }
    setState('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new Ctx();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let smooth = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
        smooth = smooth * 0.7 + rms * 0.3;
        setLevel(smooth);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      setState('on');
      return true;
    } catch {
      setState('denied');
      return false;
    }
  }, []);

  useEffect(() => stop, [stop]);

  return { state, level, start, stop };
};

/** Bars for a level meter: how many of `count` bars are lit for a level 0..1. */
export const litBars = (level: number, count: number) => Math.round(Math.min(1, level * 1.4) * count);
