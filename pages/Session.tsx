import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowRight, AudioLines, Captions, Check, ChevronUp, Clock, Download, Mic, MicOff, MessageSquare, Pause, Play,
  RotateCw, Volume2, X, BarChart3, Wind,
} from 'lucide-react';
import { ConnectionStatus, SessionReport, TranscriptItem } from '../types';
import { LiveClient } from '../services/liveClient';
import { buildSessionInstruction } from '../services/sessionPrompts';
import { FILLER_WORDS, LANGUAGES } from '../constants';
import { ActiveSessionState, useStore } from '../state/store';
import { navigate } from '../state/router';
import { CoachLive, LiveCoachState } from '../ui/Coach';
import { Icon } from '../ui/Icon';
import { Blob, Modal, Sheet, Sparkle, Switch, Tabs, clock, useMedia } from '../ui/primitives';
import { scenarioTone, toneClass } from '../ui/tones';

const FILLER_WORD_REGEX = new RegExp(`\\b(${FILLER_WORDS.join('|')})\\b`, 'gi');
const TAG_CLEAN_REGEX = /\[{1,2}(?:E|I|B|Emotion|Intent|Behavior):\s*[^\]]+\]{1,2}/gi;
const EMOTION_REGEX = /\[{1,2}(?:E|Emotion):\s*([^\]]+)\]{1,2}/i;
const INTENT_REGEX = /\[{1,2}(?:I|Intent):\s*([^\]]+)\]{1,2}/i;
const PRONUNCIATION_TIP_REGEX = /Tip:\s*['"“]?([^'"“”]+)['"”]?\s*-\s*([^[\n\r\]]+)/i;

type Tip = { word: string; correction: string; id: string };
type Phase = 'IN' | 'HOLD' | 'OUT' | 'END';

const cleanText = (t: string) => t.replace(PRONUNCIATION_TIP_REGEX, '').replace(TAG_CLEAN_REGEX, '').trim();

const STAGE: Record<LiveCoachState, { fill: string; coachBg: string }> = {
  connecting: { fill: 'well', coachBg: '#b08cff' },
  speaking: { fill: '', coachBg: '' },
  listening: { fill: 'f-sun', coachBg: '#6ea8fe' },
  breathing: { fill: 'f-mint', coachBg: '#f7a1c0' },
  error: { fill: 'f-pink', coachBg: '#6ea8fe' },
  paused: { fill: 'f-sunken', coachBg: '#ffd84d' },
};

const BREATH_TEXT: Record<Exclude<Phase, 'END'>, [string, string]> = {
  IN: ['Inhale deeply', 'Fill your lungs with confidence.'],
  HOLD: ['Hold', 'Stay relaxed. Let it settle.'],
  OUT: ['Exhale slowly', 'Let the tension go.'],
};

/** Speak a word with the browser's own voice, for the "live fix" card. */
const sayWord = (word: string, locale: string) => {
  try {
    const u = new SpeechSynthesisUtterance(word);
    u.lang = locale;
    u.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // Speech synthesis unavailable.
  }
};

const MetricCard: React.FC<{ icon: React.ElementType; label: string; value: number; ok: boolean; warn: string; flash: boolean }> = ({
  icon: I,
  label,
  value,
  ok,
  warn,
  flash,
}) => (
  <div className={`stat transition-transform ${flash ? 'scale-[1.03]' : ''}`} style={flash ? { boxShadow: 'var(--hard)' } : undefined}>
    <span className="flex items-center gap-2 t-label">
      <I size={18} aria-hidden="true" /> {label}
    </span>
    <span className="t-stat" style={{ fontSize: 52, lineHeight: '56px' }}>
      {value}
    </span>
    <span className="badge self-start">
      {ok ? <Check size={12} strokeWidth={2.6} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />} {ok ? 'Looking good' : warn}
    </span>
  </div>
);

const LiveSession: React.FC<{ session: ActiveSessionState }> = ({ session }) => {
  const { avatar, prefs, finishSession, abandonSession } = useStore();
  const { scenario, settings, initialTranscript } = session;
  const tone = scenarioTone(scenario);
  const lang = LANGUAGES.find((l) => (l.promptName || l.name) === settings.language);
  const isLanguage = scenario.id === 'language_tutor' || scenario.id.startsWith('language_');

  const [status, setStatus] = useState<ConnectionStatus>(ConnectionStatus.CONNECTING);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>(initialTranscript || []);
  const [fillerCount, setFillerCount] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [tips, setTips] = useState<Tip[]>([]);
  const [perception, setPerception] = useState<{ emotion: string; intent: string } | null>(null);
  const [breathPhase, setBreathPhase] = useState<Phase>('END');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState(false);
  const [captions, setCaptions] = useState(prefs.captionsByDefault);
  const showMetrics = prefs.showLiveMetrics;
  const [tab, setTab] = useState<'metrics' | 'transcript'>('metrics');
  const [sheet, setSheet] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [alert, setAlert] = useState<'filler' | 'pause' | null>(null);
  const [visible, setVisible] = useState(40);

  const desktop = useMedia('(min-width: 1024px)');
  const volumeRef = useRef({ input: 0, output: 0 });
  const getLevels = useCallback(() => volumeRef.current, []);
  const clientRef = useRef<LiveClient | null>(null);
  const mountedRef = useRef(true);
  const lastActivityRef = useRef(Date.now());
  const lastModelTextRef = useRef(0);
  const userWordsRef = useRef(0);
  const lastTurnCompletedRef = useRef(true);
  const alertTimer = useRef<number | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);

  const flash = (kind: 'filler' | 'pause') => {
    setAlert(kind);
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
    alertTimer.current = window.setTimeout(() => setAlert(null), 2000);
  };

  const addTip = useCallback((word: string, correction: string) => {
    setTips((prev) => {
      if (prev.length > 0 && prev[0].word.toLowerCase() === word.toLowerCase()) return prev;
      return [{ word, correction, id: `${Date.now()}-${word}` }, ...prev].slice(0, 15);
    });
  }, []);

  const handleTranscript = useCallback(
    (text: string, isUser: boolean, isFinal: boolean) => {
      if (!mountedRef.current) return;
      const chunk = text.replace(TAG_CLEAN_REGEX, '');
      if (!chunk.replace(/\s/g, '').length && !isFinal) return;

      if (isUser) {
        lastActivityRef.current = Date.now();
        userWordsRef.current += chunk.split(/\s+/).filter(Boolean).length;
        const matches = chunk.match(FILLER_WORD_REGEX);
        if (matches) {
          setFillerCount((f) => f + matches.length);
          flash('filler');
        }
      } else {
        lastModelTextRef.current = Date.now();
        const tip = chunk.match(PRONUNCIATION_TIP_REGEX);
        if (tip) addTip(tip[1].trim(), tip[2].trim());
        const e = text.match(EMOTION_REGEX);
        const i = text.match(INTENT_REGEX);
        if (e || i) {
          setPerception((prev) => ({
            emotion: e ? e[1].trim() : prev?.emotion || 'Neutral',
            intent: i ? i[1].trim() : prev?.intent || 'Neutral',
          }));
        }
      }
      const role: TranscriptItem['role'] = isUser ? 'user' : 'model';
      setTranscripts((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && !lastTurnCompletedRef.current) {
          return [...prev.slice(0, -1), { ...last, text: last.text + chunk }];
        }
        lastTurnCompletedRef.current = false;
        return [...prev, { id: `${Date.now()}-${role}`, role, text: chunk, timestamp: Date.now() }];
      });
      if (isFinal) lastTurnCompletedRef.current = true;
    },
    [addTip],
  );

  const connect = useCallback(async () => {
    setStatus(ConnectionStatus.CONNECTING);
    setErrorMessage(null);
    try {
      if (clientRef.current) {
        await clientRef.current.disconnect();
        clientRef.current = null;
      }
      const client = new LiveClient(
        handleTranscript,
        (inV, outV) => {
          volumeRef.current = { input: inV, output: outV };
        },
        () => {},
        (emotion, intent) => mountedRef.current && setPerception({ emotion, intent }),
        (phase) => mountedRef.current && setBreathPhase(phase),
        () => {
          if (!mountedRef.current) return;
          setStatus(ConnectionStatus.CONNECTED);
          setErrorMessage(null);
        },
        () => mountedRef.current && !finishedRef.current && setStatus(ConnectionStatus.DISCONNECTED),
        (err) => {
          if (!mountedRef.current) return;
          setStatus(ConnectionStatus.ERROR);
          setErrorMessage(err.message || 'Connection failed');
        },
        (word, correction) => mountedRef.current && addTip(word, correction),
      );
      clientRef.current = client;
      // A reconnect continues from the transcript so far.
      const history = transcripts.length ? transcripts : initialTranscript;
      await client.connect(buildSessionInstruction(scenario, settings, history), settings.voiceName, settings.audioQuality || 'standard');
      if (muted) client.setMicMuted(true);
    } catch (err: any) {
      console.error('Connection attempt failed:', err);
      if (mountedRef.current) {
        setStatus(ConnectionStatus.ERROR);
        setErrorMessage(err?.message || 'Failed to establish connection');
      }
    }
    // Reconnecting reads the latest transcript on purpose; the first connect runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario, settings, handleTranscript, addTip]);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      clientRef.current?.disconnect();
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connected = status === ConnectionStatus.CONNECTED;
  const failed = status === ConnectionStatus.ERROR || status === ConnectionStatus.DISCONNECTED;

  // Timer: counts only connected, unpaused time.
  useEffect(() => {
    if (!connected || paused) return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [connected, paused]);

  // Speaking: the coach's audio is playing, or text arrived very recently.
  useEffect(() => {
    const t = window.setInterval(() => {
      const speaking = volumeRef.current.output > 0.012 || Date.now() - lastModelTextRef.current < 700;
      setIsSpeaking((s) => (s === speaking ? s : speaking));
    }, 150);
    return () => clearInterval(t);
  }, []);

  // Long-pause detection (ported as-is from the original session screen).
  useEffect(() => {
    const NOISE_THRESHOLD = 0.05;
    const interval = window.setInterval(() => {
      if (!connected || paused || muted || isSpeaking || breathPhase !== 'END') {
        lastActivityRef.current = Date.now();
        return;
      }
      if (volumeRef.current.input > NOISE_THRESHOLD) {
        lastActivityRef.current = Date.now();
      } else {
        const silence = Date.now() - lastActivityRef.current;
        const lastUser = [...transcripts].reverse().find((t) => t.role === 'user');
        const endOfThought = lastUser ? /[.?!]$/.test(lastUser.text.trim()) : true;
        const threshold = endOfThought ? 4500 : 2400;
        if (silence > threshold && silence < threshold + 300) {
          setPauseCount((c) => c + 1);
          flash('pause');
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, [connected, paused, muted, isSpeaking, breathPhase, transcripts]);

  // Warn before closing the tab mid-session.
  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (transcripts.length > 0 && !finishedRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [transcripts.length]);

  // Keep the transcript scrolled to the newest line.
  useLayoutEffect(() => {
    const el = transcriptRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 200) el.scrollTop = el.scrollHeight;
  }, [transcripts, tab, sheet]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    clientRef.current?.setMicMuted(next || paused);
  };
  const togglePause = (value?: boolean) => {
    const next = value ?? !paused;
    setPaused(next);
    clientRef.current?.setPaused(next).then(() => {
      if (!next && muted) clientRef.current?.setMicMuted(true);
    });
  };

  const skipBreathing = () => {
    setBreathPhase('END');
    clientRef.current?.sendText("Let's skip the breathing exercise. Please start the role-play now.");
  };

  const buildReport = (): SessionReport => {
    const durationSeconds = Math.max(elapsed, 1);
    const mins = Math.max(durationSeconds / 60, 0.1);
    return {
      durationSeconds,
      fillerWordCount: fillerCount,
      awkwardPauseCount: pauseCount,
      hesitationScore: Math.round((fillerCount / mins) * 2.5 + (pauseCount / mins) * 7.5),
      fillerWordsPerMinute: Number((fillerCount / mins).toFixed(1)),
      paceWPM: Math.round(userWordsRef.current / mins),
      transcript: transcripts,
      dominantEmotion: perception?.emotion,
      dominantIntent: perception?.intent,
      pronunciationTips: tips.map(({ word, correction }) => ({ word, correction })),
    };
  };

  const end = (saveForLater: boolean) => {
    finishedRef.current = true;
    const audio = clientRef.current?.getSessionRecording() || undefined;
    finishSession(buildReport(), saveForLater, audio);
  };

  const exitAfterError = () => {
    if (transcripts.some((t) => t.role === 'user')) return end(true);
    finishedRef.current = true;
    abandonSession();
    navigate(`/practise/${encodeURIComponent(scenario.id)}/setup`, { replace: true });
  };

  const openEnd = () => {
    if (failed) return exitAfterError();
    if (!paused) togglePause(true);
    setEndOpen(true);
  };
  const keepPractising = () => {
    setEndOpen(false);
    togglePause(false);
  };

  const coachState: LiveCoachState = status === ConnectionStatus.CONNECTING
    ? 'connecting'
    : failed
      ? 'error'
      : paused
        ? 'paused'
        : breathPhase !== 'END'
          ? 'breathing'
          : isSpeaking
            ? 'speaking'
            : 'listening';

  const lastModel = useMemo(() => {
    for (let i = transcripts.length - 1; i >= 0; i--) if (transcripts[i].role === 'model') return cleanText(transcripts[i].text);
    return '';
  }, [transcripts]);

  const caption = (() => {
    switch (coachState) {
      case 'connecting':
        return { icon: Mic, title: 'Your coach is joining…', text: 'Establishing a live voice stream. Allow the microphone if your browser asks.' };
      case 'error':
        return {
          icon: AlertTriangle,
          title: status === ConnectionStatus.ERROR ? 'Connection failed' : 'Session disconnected',
          text: errorMessage && !/^(failed|connection failed)/i.test(errorMessage) ? errorMessage : 'We couldn’t reach your coach. Check your internet connection and try again.',
        };
      case 'paused':
        return { icon: Pause, title: 'Paused', text: 'Your coach is waiting. Press play when you are ready.' };
      case 'speaking':
        return { icon: Volume2, title: 'Coach is speaking', text: captions ? lastModel.slice(-160) : '' };
      default:
        return { icon: muted ? MicOff : Mic, title: muted ? 'Your mic is muted' : 'Your turn. I’m listening.', text: muted ? 'Unmute when you are ready to speak.' : '' };
    }
  })();

  const CaptionIcon = caption.icon;
  const stageFill = coachState === 'speaking' ? toneClass(tone) : STAGE[coachState].fill;
  const coachBg = coachState === 'speaking' ? (tone === 'sky' ? '#6ea8fe' : tone === 'mint' ? '#8ee0b8' : tone === 'pink' ? '#f7a1c0' : tone === 'sun' ? '#ffd84d' : '#b08cff') : STAGE[coachState].coachBg;
  const mins = Math.max(elapsed / 60, 0.5);
  const fillersOk = fillerCount / mins <= 2;
  const pausesOk = pauseCount <= 2;

  const statusLabel =
    coachState === 'connecting' ? 'Connecting' : failed ? 'Disconnected' : paused ? 'Paused' : breathPhase !== 'END' ? 'Calming exercise' : 'Connected';
  const statusColor = coachState === 'connecting' ? 'var(--accent)' : failed ? 'var(--pink)' : paused ? 'var(--line)' : 'var(--mint)';

  const shown = transcripts.slice(-visible);

  const transcriptList = (
    <div ref={transcriptRef} className="flex max-h-[52vh] flex-col gap-3 overflow-y-auto pr-1 lg:max-h-none lg:flex-1" aria-live="polite">
      {transcripts.length > visible && (
        <button type="button" className="btn btn-s btn-sm self-center" onClick={() => setVisible((v) => v + 40)}>
          Show earlier messages
        </button>
      )}
      {shown.length === 0 && <p className="t-bs muted py-6 text-center">The conversation will appear here as you talk.</p>}
      {shown.map((t) => {
        const text = cleanText(t.text);
        if (!text) return null;
        return (
          <div key={t.id} className={`bub ${t.role === 'user' ? 'me' : 'ai'}`} lang={t.role === 'model' ? lang?.locale : undefined}>
            {text}
          </div>
        );
      })}
    </div>
  );

  const metrics = (
    <div className="flex flex-col gap-4">
      {showMetrics && <div className="grid grid-cols-2 gap-3">
        <MetricCard icon={MessageSquare} label="Fillers" value={fillerCount} ok={fillersOk} warn="A few more than usual" flash={alert === 'filler'} />
        <MetricCard icon={Clock} label="Long pauses" value={pauseCount} ok={pausesOk} warn="Take a breath first" flash={alert === 'pause'} />
      </div>}
      {tips[0] ? (
        <div className="card f-sky flex flex-col gap-2 pop-in" key={tips[0].id}>
          <div className="flex items-start justify-between">
            <span className="badge bold">
              <AudioLines size={14} aria-hidden="true" /> Live fix
            </span>
            <button type="button" className="btn btn-s btn-icon" style={{ background: '#fff', color: '#1a1a2e' }} onClick={() => sayWord(tips[0].word, lang?.locale || 'en')} aria-label={`Hear “${tips[0].word}”`}>
              <Volume2 size={20} aria-hidden="true" />
            </button>
          </div>
          <p className="t-hlg" lang={lang?.locale}>
            “{tips[0].word}”
          </p>
          <p className="t-b muted">{tips[0].correction}</p>
        </div>
      ) : (
        <div className="card f-sunken flex flex-col gap-1 text-center">
          <AudioLines size={22} className="mx-auto" aria-hidden="true" />
          <p className="t-label">Pronunciation fixes appear here</p>
          <p className="t-bs muted">Your coach points out words to polish as you speak.</p>
        </div>
      )}
      {tips.length > 1 && (
        <div className="card well flex flex-col gap-2">
          <p className="t-label">Earlier fixes</p>
          {tips.slice(1).map((t) => (
            <div key={t.id} className="list-row" style={{ padding: '8px 14px' }}>
              <span className="t-label" lang={lang?.locale}>
                {t.word}
              </span>
              <span className="t-bs muted flex-1">{t.correction}</span>
              <Check size={18} aria-hidden="true" />
            </div>
          ))}
        </div>
      )}
      {perception && perception.emotion && showMetrics && (
        <p className="t-bs muted">
          You sound <b className="text-ink">{perception.emotion.toLowerCase()}</b>
          {perception.intent && perception.intent !== 'Neutral' ? <> · intent: <b className="text-ink">{perception.intent}</b></> : null}
        </p>
      )}
    </div>
  );

  const breathingCard = (
    <div className="flex flex-col gap-4">
      <div className="card f-sunsoft flex flex-col gap-3">
        <h2 className="t-hmd">4-7-8 breathing</h2>
        <p className="t-b muted">Breathe in through your nose for 4, hold for 7, and breathe out slowly for 8. Your role-play begins afterwards.</p>
        <button type="button" className="btn btn-p btn-lg btn-blk" onClick={skipBreathing}>
          <ArrowRight size={20} strokeWidth={2.4} aria-hidden="true" /> Skip to practice
        </button>
      </div>
      <div className="card well">
        <p className="t-label">Tip</p>
        <p className="t-bs muted mt-1">Close your eyes if you like. Your coach does too.</p>
      </div>
    </div>
  );

  const skeleton = (
    <div className="flex flex-col gap-4">
      {[0, 1].map((i) => (
        <div key={i} className="card well flex flex-col gap-3">
          <span className="skel w-1/2" />
          <span className="skel w-3/4" />
          <span className="skel w-1/3" />
        </div>
      ))}
    </div>
  );

  const errorActions = (
    <div className="flex flex-col gap-3">
      {transcripts.some((t) => t.role === 'user') && (
        <div className="banner f-ok">
          <Check size={20} className="flex-none" aria-hidden="true" />
          <span>
            <b>Your progress is safe.</b> Exit saves your session so you can pick it up later.
          </span>
        </div>
      )}
      <button type="button" className="btn btn-p btn-lg btn-blk" onClick={connect}>
        <RotateCw size={20} aria-hidden="true" /> Retry connection
      </button>
      <button type="button" className="btn btn-g btn-lg btn-blk" onClick={exitAfterError}>
        Exit session
      </button>
    </div>
  );

  const breathing = coachState === 'breathing' ? (breathPhase as Exclude<Phase, 'END'>) : null;
  const sideOpen = !focus;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas lg:min-h-screen">
      <header className="flex items-center justify-between gap-3 px-4 pt-4 lg:px-8 lg:pt-6">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" className="hidden items-center gap-2 t-label lg:flex mr-2" onClick={openEnd}>
            <X size={20} strokeWidth={2.4} aria-hidden="true" /> Exit
          </button>
          <span className={`tile ${toneClass(tone)}`}>
            <Icon name={scenario.icon} size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="t-label lg:t-hsm truncate">
              {scenario.title}
              {isLanguage && lang ? ` · ${lang.id === 'zh' ? 'Mandarin' : lang.name}` : ''}
            </h1>
            <p className="t-cap muted flex items-center gap-1.5" role="status">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-outline" style={{ background: statusColor }} />
              {statusLabel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 t-label lg:flex">
            Focus mode <Switch on={focus} onChange={setFocus} label="Focus mode: hide the side panel" />
          </span>
          <span className="badge bold" style={{ minHeight: 36, padding: '4px 14px', fontSize: 14 }} aria-label={`Session time ${clock(elapsed)}`}>
            <Clock size={14} aria-hidden="true" /> {clock(elapsed)}
          </span>
        </div>
      </header>

      <div className={`flex flex-1 flex-col gap-4 px-4 pb-4 pt-4 lg:grid lg:gap-6 lg:px-8 lg:pb-8 lg:pt-6 ${sideOpen ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : 'lg:grid-cols-1'}`}>
        <div className="flex flex-1 flex-col gap-4 lg:gap-4">
          {/* Stage */}
          <section className={`relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[32px] border-[2.5px] border-outline transition-colors duration-500 ${stageFill}`} style={{ minHeight: 360 }} aria-label="Coach">
            <Blob size={220} color={coachState === 'listening' ? '#6ea8fe' : '#ffd84d'} style={{ left: -70, bottom: 30 }} />
            <Blob size={160} color={coachState === 'error' ? '#ffffff' : coachState === 'speaking' && tone === 'mint' ? '#6ea8fe' : '#f7a1c0'} style={{ right: -40, top: -30 }} rotate={50} />
            <Sparkle size={30} color={coachState === 'connecting' ? '#ffd84d' : '#ffffff'} style={{ left: 30, top: 30 }} />
            <Sparkle size={26} color={coachState === 'connecting' ? '#b08cff' : '#ffd84d'} style={{ right: 36, top: 66 }} delay=".8s" />

            {alert && showMetrics && (
              <div className="toast absolute left-1/2 top-4 z-10 -translate-x-1/2 pop-in f-sunsoft" role="status">
                <AlertTriangle size={16} aria-hidden="true" /> {alert === 'filler' ? 'Filler word detected' : 'Long pause'}
              </div>
            )}

            <div className="relative -mt-16 flex items-center justify-center lg:-mt-10">
              {coachState === 'breathing' ? (
                <div className="relative flex items-center justify-center" style={{ width: 300, height: 300, maxWidth: '80vw', maxHeight: '80vw' }}>
                  <span
                    className="halo bg-white border-[2px] border-outline"
                    style={{
                      inset: 0,
                      transform: `scale(${breathPhase === 'OUT' ? 0.72 : 1})`,
                      transition: prefs.reduceMotion ? 'none' : `transform ${breathPhase === 'IN' ? 4 : breathPhase === 'OUT' ? 8 : 0.3}s ease-in-out`,
                    }}
                  />
                  <span className="halo border-[2.5px] border-outline" style={{ width: 180, height: 180, background: '#ffd84d' }} />
                  <CoachLive config={avatar} state="breathing" getLevels={getLevels} size={132} background={coachBg} reduceMotion={prefs.reduceMotion} />
                </div>
              ) : (
                <CoachLive config={avatar} state={coachState} getLevels={getLevels} size={desktop ? 250 : 150} background={coachBg} reduceMotion={prefs.reduceMotion} />
              )}
            </div>

            {/* Caption */}
            <div className="absolute inset-x-4 bottom-4 lg:inset-x-6 lg:bottom-5">
              {breathing ? (
                <div className="rounded-[24px] border-[2.5px] border-outline bg-surface p-4 text-center" aria-live="polite">
                  <p className="t-hmd lg:t-hlg">{BREATH_TEXT[breathing][0]}</p>
                  <p className="t-bs muted lg:t-b">{BREATH_TEXT[breathing][1]}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(['IN', 'HOLD', 'OUT'] as const).map((p) => (
                      <span key={p} className={`badge bold justify-center ${breathPhase === p ? 'f-sun' : ''}`}>
                        {p === 'IN' ? 'Inhale 4' : p === 'HOLD' ? 'Hold 7' : 'Exhale 8'}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-[24px] border-[2.5px] border-outline bg-surface p-4" aria-live="polite">
                  <span className="tile tile-sm f-sunsoft">
                    <CaptionIcon size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="t-hsm lg:t-hmd">{caption.title}</p>
                    {caption.text && (
                      <p className="t-bs muted line-clamp-3" lang={coachState === 'speaking' ? lang?.locale : undefined}>
                        {caption.text}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Mobile summary bar / breathing skip / error actions */}
          <div className="lg:hidden">
            {failed ? (
              errorActions
            ) : coachState === 'breathing' ? (
              <button type="button" className="btn btn-p btn-blk" onClick={skipBreathing}>
                <Wind size={20} aria-hidden="true" /> Skip to practice
              </button>
            ) : (
              <div className="card flex items-center gap-3" style={{ padding: '10px 10px 10px 16px' }}>
                {showMetrics ? (
                  <>
                    <span className="flex items-center gap-1.5 t-label">
                      <MessageSquare size={16} aria-hidden="true" /> {fillerCount} filler{fillerCount === 1 ? '' : 's'}
                    </span>
                    <span className="flex items-center gap-1.5 t-label">
                      <Clock size={16} aria-hidden="true" /> {pauseCount} pause{pauseCount === 1 ? '' : 's'}
                    </span>
                  </>
                ) : (
                  <span className="t-label">Fixes and transcript</span>
                )}
                <span className="flex-1" />
                <button type="button" className="btn btn-s btn-sm" onClick={() => setSheet(true)} aria-haspopup="dialog">
                  Details <ChevronUp size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Controls */}
          {!failed && (
            <div className="flex items-center justify-center gap-3">
              <button type="button" className={`btn btn-icon ${muted ? 'btn-i' : 'btn-s'}`} style={{ width: 56, height: 56 }} onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} disabled={!connected}>
                {muted ? <MicOff size={22} aria-hidden="true" /> : <Mic size={22} aria-hidden="true" />}
              </button>
              <button type="button" className={`btn btn-icon ${paused ? 'btn-i' : 'btn-s'}`} style={{ width: 56, height: 56 }} onClick={() => togglePause()} aria-pressed={paused} aria-label={paused ? 'Resume session' : 'Pause session'} disabled={!connected}>
                {paused ? <Play size={22} fill="currentColor" aria-hidden="true" /> : <Pause size={22} aria-hidden="true" />}
              </button>
              <button type="button" className={`btn btn-icon ${captions ? 'btn-i' : 'btn-s'}`} style={{ width: 56, height: 56 }} onClick={() => setCaptions((c) => !c)} aria-pressed={captions} aria-label={captions ? 'Hide captions' : 'Show captions'}>
                <Captions size={22} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn-s btn-lg hidden lg:inline-flex" onClick={() => end(true)} disabled={transcripts.length === 0}>
                <Download size={20} aria-hidden="true" /> Save and finish later
              </button>
              <button type="button" className="btn btn-g btn-lg flex-1 lg:flex-none" onClick={openEnd}>
                End session
              </button>
            </div>
          )}
        </div>

        {/* Side panel (desktop) */}
        {sideOpen && (
          <aside className="hidden flex-col gap-4 lg:flex" aria-label="Live details">
            {coachState === 'connecting' ? (
              skeleton
            ) : failed ? (
              errorActions
            ) : coachState === 'breathing' ? (
              breathingCard
            ) : (
              <>
                <Tabs
                  value={tab}
                  onChange={setTab}
                  label="Live details"
                  options={[
                    { id: 'metrics', label: <><BarChart3 size={18} aria-hidden="true" /> Metrics</> },
                    { id: 'transcript', label: <><Captions size={18} aria-hidden="true" /> Transcript</> },
                  ]}
                />
                {tab === 'metrics' ? metrics : <div className="card flex max-h-[calc(100vh-220px)] flex-col">{transcriptList}</div>}
              </>
            )}
          </aside>
        )}
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} labelledBy="sheet-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="sheet-title" className="t-hmd">
            Live details
          </h2>
          <Tabs
            value={tab}
            onChange={setTab}
            label="Live details"
            options={[
              { id: 'metrics', label: 'Metrics' },
              { id: 'transcript', label: 'Transcript' },
            ]}
          />
        </div>
        {tab === 'metrics' ? metrics : transcriptList}
      </Sheet>

      <Modal open={endOpen} onClose={keepPractising} labelledBy="end-title">
        <div className="flex items-start gap-3">
          <span className="tile f-sun">
            <Check size={24} strokeWidth={2.6} aria-hidden="true" />
          </span>
          <div>
            <h2 id="end-title" className="t-hmd">
              End this session?
            </h2>
            <p className="t-bs muted mt-1">
              You’ve practised for {Math.floor(elapsed / 60)} minute{Math.floor(elapsed / 60) === 1 ? '' : 's'} {elapsed % 60} second{elapsed % 60 === 1 ? '' : 's'}.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <button type="button" className="btn btn-p btn-lg btn-blk" onClick={() => end(false)}>
            <Check size={20} strokeWidth={2.6} aria-hidden="true" /> Finish and see report
          </button>
          <button type="button" className="btn btn-g btn-blk" onClick={() => end(true)} disabled={transcripts.length === 0}>
            Save and finish later
          </button>
          <button type="button" className="btn btn-s btn-blk" onClick={keepPractising}>
            Keep practising
          </button>
        </div>
      </Modal>
    </div>
  );
};

const Session: React.FC = () => {
  const { activeSession } = useStore();
  useEffect(() => {
    if (!activeSession) navigate('/practise', { replace: true });
  }, [activeSession]);
  if (!activeSession) return null;
  return <LiveSession key={activeSession.startedAt} session={activeSession} />;
};

export default Session;
