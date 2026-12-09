import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Briefcase, Check, Globe, Mic, Pause, Play, Wine, Zap, Loader2 } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { CoachArt } from '../ui/Coach';
import { Blob, Sparkle } from '../ui/primitives';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { PracticeGoal } from '../types';
import { useMicLevel } from '../ui/useMic';
import { MicBars, MicStatusBadge } from '../ui/MicMeter';
import { getVoiceMetadata } from '../constants';
import { previewVoice } from '../services/resourceGenerator';

/** A narrow centred column, full height, for the pre-sign-in flow. */
const Column: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-canvas">
    <div className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col px-5 pt-5 pb-6">{children}</div>
  </div>
);

const Steps: React.FC<{ step: 1 | 2 | 3 }> = ({ step }) => (
  <div className="flex items-center gap-2" aria-label={`Step ${step} of 3`}>
    {[1, 2, 3].map((n) => (
      <span key={n} className="h-3 flex-1 rounded-full border-2 border-outline" style={{ background: n <= step ? 'var(--brand)' : 'var(--surface)' }} />
    ))}
    <span className="t-label ml-1 whitespace-nowrap">{step} of 3</span>
  </div>
);

export const Welcome: React.FC = () => {
  const { avatar } = useStore();
  return (
    <Column>
      <header className="flex items-center justify-between">
        <Logo size={36} textSize={22} />
        <a href="#/login" className="t-label txt-link">
          Log in
        </a>
      </header>
      <div className="relative mt-5 overflow-hidden rounded-[28px] border-[2.5px] border-outline f-sky" style={{ aspectRatio: '1 / 1.08' }}>
        <Blob size={260} color="#ffd84d" style={{ left: -90, bottom: -100 }} />
        <Blob size={200} color="#f7a1c0" style={{ right: -70, top: -40 }} rotate={40} />
        <Sparkle size={32} style={{ left: 36, top: 38 }} />
        <Sparkle size={26} color="#ffffff" style={{ right: 26, top: 70 }} delay=".6s" />
        <Sparkle size={28} style={{ right: 16, top: '68%' }} delay="1.2s" />
        <div className="absolute inset-x-0 top-[8%] flex justify-center">
          <div className="bob">
            <CoachArt config={avatar} mood="speaking" size={220} background="#f4876a" label="Your coach" />
          </div>
        </div>
        <span className="badge absolute bg-surface" style={{ left: 18, top: '70%' }}>
          <Briefcase size={14} aria-hidden="true" /> Job interviews
        </span>
        <span className="badge absolute bg-surface" style={{ right: 18, top: '62%' }}>
          <Globe size={14} aria-hidden="true" /> 8 languages
        </span>
        <span className="badge absolute bg-surface" style={{ left: '28%', top: '82%' }}>
          <Wine size={14} aria-hidden="true" /> Small talk
        </span>
      </div>
      <h1 className="t-dlg mt-6">Say it out loud. Say it with ease.</h1>
      <p className="t-bl muted mt-3">
        Your AI voice coach plays the interviewer, the party guest or the tutor, and helps you speak with less hesitation.
      </p>
      <div className="flex-1 min-h-6" />
      <a href="#/start/goal" className="btn btn-p btn-lg btn-blk mt-6">
        Get started <ArrowRight size={22} strokeWidth={2.4} aria-hidden="true" />
      </a>
      <p className="t-bs muted text-center mt-3">Free to start. Needs your microphone.</p>
    </Column>
  );
};

const GOALS: { id: PracticeGoal; title: string; text: string; tone: string; icon: React.ElementType }[] = [
  { id: 'interview', title: 'Ace my interviews', text: 'Behavioural questions and a debrief.', tone: 'f-sky', icon: Briefcase },
  { id: 'language', title: 'Practise a language', text: 'Conversation in eight languages.', tone: 'f-mint', icon: Globe },
  { id: 'social', title: 'Feel easier socially', text: 'Small talk, with a breathing warm-up.', tone: 'f-pink', icon: Wine },
  { id: 'fluency', title: 'Speak more fluently', text: 'Fewer fillers and long pauses.', tone: 'f-sun', icon: Zap },
];

export const GoalStep: React.FC = () => {
  const { prefs, setPrefs } = useStore();
  const [goal, setGoal] = useState<PracticeGoal>(prefs.goal || 'interview');
  return (
    <Column>
      <Steps step={1} />
      <h1 className="t-dlg mt-7">What would you like to practise?</h1>
      <p className="t-b muted mt-2">Pick one. You can try the others any time.</p>
      <div className="mt-5 flex flex-col gap-3" role="radiogroup" aria-label="Practice goal">
        {GOALS.map(({ id, title, text, tone, icon: I }) => {
          const on = goal === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setGoal(id)}
              className={`card ${tone} hover-lift flex items-center gap-4 text-left`}
              style={on ? { outline: '3px solid var(--focus)', outlineOffset: 3 } : undefined}
            >
              <span className="tile bg-surface">
                <I size={24} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="t-hsm block">{title}</span>
                <span className="t-bs block" style={{ opacity: 0.85 }}>
                  {text}
                </span>
              </span>
              <span
                className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border-[2.5px] border-outline"
                style={{ background: on ? 'var(--inverse)' : 'var(--surface)', color: 'var(--on-inverse)' }}
                aria-hidden="true"
              >
                {on && <Check size={20} strokeWidth={2.8} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex-1 min-h-6" />
      <button
        type="button"
        className="btn btn-p btn-lg btn-blk mt-6"
        onClick={() => {
          setPrefs({ goal });
          navigate('/start/mic');
        }}
      >
        Continue
      </button>
    </Column>
  );
};

export const MicStep: React.FC = () => {
  const mic = useMicLevel();
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (mic.level > 0.18) setHeard(true);
  }, [mic.level]);

  return (
    <Column>
      <Steps step={2} />
      <div className="relative mx-auto mt-8 flex h-[200px] w-[200px] items-center justify-center rounded-full border-[3px] border-line">
        <Sparkle size={30} style={{ left: -30, top: 14 }} />
        <Sparkle size={22} color="#f7a1c0" style={{ right: -24, bottom: 28 }} delay=".8s" />
        <div
          className="flex h-[156px] w-[156px] items-center justify-center rounded-full border-[2.5px] border-outline f-mint transition-transform"
          style={{ transform: `scale(${1 + mic.level * 0.12})` }}
        >
          <div className="flex h-[92px] w-[92px] items-center justify-center rounded-full border-[2.5px] border-outline bg-surface">
            <Mic size={36} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
      </div>
      <h1 className="t-dlg mt-7 text-center">Let your coach hear you</h1>
      <p className="t-b muted mt-3 text-center">
        Your coach only listens while a session is running. You can change this any time in your browser settings.
      </p>
      <div className="card well mt-6 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="t-label">Check your sound</span>
          <MicStatusBadge state={mic.state} heard={heard} />
        </div>
        <MicBars level={mic.level} />
        <p className="t-bs muted" role="status">
          {mic.state === 'denied'
            ? 'Your browser blocked the microphone. Allow it from the address bar, then try again.'
            : mic.state === 'unsupported'
              ? 'This browser cannot use a microphone. Try a recent Chrome, Edge, Firefox or Safari.'
              : heard
                ? 'We can hear you. You are ready.'
                : 'Say “hello” and watch the bars move.'}
        </p>
      </div>
      <div className="flex-1 min-h-6" />
      {mic.state === 'on' ? (
        <button
          type="button"
          className="btn btn-p btn-lg btn-blk mt-6"
          onClick={() => {
            mic.stop();
            navigate('/start/coach');
          }}
        >
          Continue <ArrowRight size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className="btn btn-p btn-lg btn-blk mt-6" onClick={mic.start} disabled={mic.state === 'asking'}>
          <Mic size={22} strokeWidth={2.4} aria-hidden="true" />
          {mic.state === 'denied' ? 'Try again' : 'Allow microphone'}
        </button>
      )}
      <a href="#/start/coach" className="btn btn-s btn-blk mt-3" onClick={() => mic.stop()}>
        Maybe later
      </a>
    </Column>
  );
};

const ONBOARD_VOICES = ['Kore', 'Puck', 'Fenrir'];

/** A play button that speaks a short sample in the given voice. */
export const useVoicePreview = () => {
  const [playing, setPlaying] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audioRef.current?.pause(), []);
  const toggle = async (voice: string) => {
    if (playing === voice) {
      audioRef.current?.pause();
      setPlaying(null);
      return;
    }
    audioRef.current?.pause();
    setPlaying(null);
    setLoading(voice);
    try {
      const url = await previewVoice(voice);
      if (!url) return;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setPlaying(null);
      await audio.play();
      setPlaying(voice);
    } catch {
      setPlaying(null);
    } finally {
      setLoading(null);
    }
  };
  return { playing, loading, toggle };
};

export const PreviewButton: React.FC<{ voice: string; preview: ReturnType<typeof useVoicePreview>; size?: number }> = ({
  voice,
  preview,
  size = 44,
}) => (
  <button
    type="button"
    className="btn btn-s btn-icon flex-none"
    style={{ width: size, height: size, minHeight: size }}
    onClick={(e) => {
      e.stopPropagation();
      preview.toggle(voice);
    }}
    aria-label={preview.playing === voice ? `Stop ${voice} sample` : `Play a sample of ${voice}`}
  >
    {preview.loading === voice ? (
      <Loader2 size={20} className="spin" aria-hidden="true" />
    ) : preview.playing === voice ? (
      <Pause size={20} fill="currentColor" aria-hidden="true" />
    ) : (
      <Play size={20} fill="currentColor" aria-hidden="true" />
    )}
  </button>
);

export const CoachStep: React.FC = () => {
  const { avatar, prefs, setPrefs, user } = useStore();
  const [voice, setVoice] = useState(prefs.lastSettings?.voiceName && ONBOARD_VOICES.includes(prefs.lastSettings.voiceName) ? prefs.lastSettings.voiceName : 'Kore');
  const preview = useVoicePreview();
  const coachName = prefs.coachName || 'Remy';

  const finish = () => {
    setPrefs({
      lastSettings: {
        difficulty: prefs.lastSettings?.difficulty || 'intermediate',
        speed: prefs.lastSettings?.speed || 'normal',
        language: prefs.lastSettings?.language || 'English',
        audioQuality: prefs.lastSettings?.audioQuality || 'standard',
        voiceName: voice,
      },
    });
    navigate(user ? '/home' : '/signup');
  };

  return (
    <Column>
      <Steps step={3} />
      <div className="relative mt-5 overflow-hidden rounded-[28px] border-[2.5px] border-outline f-sun" style={{ aspectRatio: '1.17 / 1' }}>
        <Blob size={220} color="#6ea8fe" style={{ left: -60, bottom: -90 }} />
        <Blob size={170} color="#f7a1c0" style={{ right: -50, top: -30 }} rotate={60} />
        <Sparkle size={30} color="#ffffff" style={{ left: 28, top: 28 }} />
        <Sparkle size={30} color="#f4876a" style={{ right: 30, top: 58 }} delay=".5s" />
        <Sparkle size={22} color="#ffffff" style={{ right: 60, bottom: 46 }} delay="1s" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bob">
            <CoachArt config={avatar} mood="idle" size={210} background="#8ee0b8" label={`${coachName}, your coach`} />
          </div>
        </div>
      </div>
      <h1 className="t-dlg mt-6">Meet {coachName}, your coach</h1>
      <p className="t-b muted mt-2">Pick a voice you like. You can restyle {coachName} later.</p>
      <div className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label="Coach voice">
        {ONBOARD_VOICES.map((v) => {
          const on = voice === v;
          return (
            <div key={v} className="flex items-center gap-2">
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setVoice(v)}
                className="flex-1 rounded-full border-[2.5px] border-outline px-4 py-1.5 text-left transition-colors"
                style={{ background: on ? 'var(--inverse)' : 'var(--surface)', color: on ? 'var(--on-inverse)' : 'var(--ink)' }}
              >
                <span className="t-label block">{v}</span>
                <span className="t-cap block" style={{ opacity: 0.8 }}>
                  {getVoiceMetadata(v).style}
                </span>
              </button>
              <PreviewButton voice={v} preview={preview} />
            </div>
          );
        })}
      </div>
      <div className="flex-1 min-h-6" />
      <button type="button" className="btn btn-p btn-lg btn-blk mt-6" onClick={finish}>
        <Play size={22} fill="currentColor" aria-hidden="true" /> Start practising
      </button>
    </Column>
  );
};
