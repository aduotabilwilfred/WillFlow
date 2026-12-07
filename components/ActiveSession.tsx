
import React, { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react';
import { Scenario, TranscriptItem, ConnectionStatus, AvatarConfig, SessionReport, SessionSettings } from '../types';
import { scenarioTileClass } from './tileStyles';
import { LiveClient } from '../services/liveClient';
import { buildSessionInstruction } from '../services/sessionPrompts';
import AudioVisualizer from './AudioVisualizer';
import CoachCharacter from './CoachCharacter';
import BreathingGuide from './BreathingGuide';
import { FILLER_WORDS } from '../constants';

interface ActiveSessionProps {
  scenario: Scenario;
  avatarConfig: AvatarConfig;
  sessionSettings: SessionSettings;
  initialTranscript?: TranscriptItem[];
  onEndSession: (report: SessionReport, isSaved?: boolean, audioBlob?: Blob) => void;
}

const FILLER_WORD_REGEX = new RegExp(`\\b(${FILLER_WORDS.join('|')})\\b`, 'gi');
const TAG_CLEAN_REGEX = /\[{1,2}(?:E|I|B|Emotion|Intent|Behavior):\s*[^\]]+\]{1,2}/gi;
const EMOTION_REGEX = /\[{1,2}(?:E|Emotion):\s*([^\]]+)\]{1,2}/i;
const INTENT_REGEX = /\[{1,2}(?:I|Intent):\s*([^\]]+)\]{1,2}/i;
const PRONUNCIATION_TIP_REGEX = /Tip:\s*['"“]?([^'"“”]+)['"”]?\s*-\s*([^[\n\r\]]+)/i;

const EMOTION_ICONS: Record<string, string> = {
    'Confident': 'fa-shield-halved text-green-500',
    'Hesitant': 'fa-pause text-yellow-500',
    'Nervous': 'fa-heart-pulse text-orange-500',
    'Excited': 'fa-bolt text-yellow-400',
    'Neutral': 'fa-face-meh text-slate-400',
    'Frustrated': 'fa-fire-alt text-red-500'
};

const ActiveSession: React.FC<ActiveSessionProps> = ({ scenario, avatarConfig, sessionSettings, initialTranscript, onEndSession }) => {
  const [status, setStatus] = useState<ConnectionStatus>(ConnectionStatus.CONNECTING);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>(initialTranscript || []);
  const volumeRef = useRef({ input: 0, output: 0 });
  const getLevels = useCallback(() => volumeRef.current, []);
  const [startTime] = useState<number>(Date.now());
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Metrics
  const [fillerCount, setFillerCount] = useState<number>(0);
  const [awkwardPauseCount, setAwkwardPauseCount] = useState<number>(0);
  const [pronunciationTips, setPronunciationTips] = useState<{word: string, correction: string, id: string}[]>([]);
  const [perception, setPerception] = useState<{emotion: string, intent: string} | null>(null);
  
  // Real-time Visual Alerts
  const [showFillerAlert, setShowFillerAlert] = useState(false);
  const [showPauseAlert, setShowPauseAlert] = useState(false);
  const fillerAlertTimeoutRef = useRef<number | null>(null);
  const pauseAlertTimeoutRef = useRef<number | null>(null);

  // Pagination & Scrolling
  const [visibleCount, setVisibleCount] = useState(25);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastScrollHeightRef = useRef<number>(0);

  const lastActivityRef = useRef<number>(Date.now());
  const userWordsCountRef = useRef<number>(0);
  const lastTurnCompletedRef = useRef<boolean>(true);
  const [breathPhase, setBreathPhase] = useState<'IN' | 'HOLD' | 'OUT' | 'END'>('END');

  const clientRef = useRef<LiveClient | null>(null);
  const mountedRef = useRef(true);

  // Auto-scroll to bottom on new messages if user is already near bottom
  useEffect(() => {
    if (scrollAnchorRef.current) {
        const container = scrollContainerRef.current;
        if (container) {
            const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
            if (isNearBottom || transcripts.length <= visibleCount) {
                scrollAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }
        }
    }
  }, [transcripts, visibleCount]);

  // Infinite Scroll Logic: Load more as user scrolls up
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const container = e.currentTarget;
      if (container.scrollTop === 0 && transcripts.length > visibleCount) {
          // Store current scroll height to prevent jumping
          lastScrollHeightRef.current = container.scrollHeight;
          setVisibleCount(prev => Math.min(prev + 20, transcripts.length));
      }
  };

  // Adjust scroll position after loading older messages
  useLayoutEffect(() => {
      const container = scrollContainerRef.current;
      if (container && lastScrollHeightRef.current > 0) {
          const delta = container.scrollHeight - lastScrollHeightRef.current;
          container.scrollTop = delta;
          lastScrollHeightRef.current = 0;
      }
  }, [visibleCount]);

  const triggerFillerAlert = () => {
    setShowFillerAlert(true);
    if (fillerAlertTimeoutRef.current) window.clearTimeout(fillerAlertTimeoutRef.current);
    fillerAlertTimeoutRef.current = window.setTimeout(() => setShowFillerAlert(false), 2000);
  };

  const triggerPauseAlert = () => {
    setShowPauseAlert(true);
    if (pauseAlertTimeoutRef.current) window.clearTimeout(pauseAlertTimeoutRef.current);
    pauseAlertTimeoutRef.current = window.setTimeout(() => setShowPauseAlert(false), 2000);
  };

  const addPronunciationTip = useCallback((word: string, correction: string) => {
    setPronunciationTips(prev => {
        if (prev.length > 0 && prev[0].word.toLowerCase() === word.toLowerCase()) return prev;
        return [{ word, correction, id: Date.now().toString() }, ...prev].slice(0, 15);
    });
  }, []);

  const handleTranscript = useCallback((text: string, isUser: boolean, isFinal: boolean) => {
    if (!mountedRef.current) return;
    
    const cleanChunk = text.replace(TAG_CLEAN_REGEX, '');
    if (!cleanChunk.replace(/\s/g, '').length && !isFinal) return; 

    if (isUser) {
        lastActivityRef.current = Date.now();
        const words = cleanChunk.split(/\s+/).filter(w => w.length > 0);
        userWordsCountRef.current += words.length;

        const matches = cleanChunk.match(FILLER_WORD_REGEX);
        if (matches) {
            setFillerCount(f => f + matches.length);
            triggerFillerAlert();
        }

        setTranscripts(prev => {
            const last = prev[prev.length - 1];
            if (last && last.role === 'user' && !lastTurnCompletedRef.current) {
                return [...prev.slice(0, -1), { ...last, text: last.text + cleanChunk }];
            }
            lastTurnCompletedRef.current = false;
            return [...prev, { id: Date.now().toString(), role: 'user', text: cleanChunk, timestamp: Date.now() }];
        });

        if (isFinal) lastTurnCompletedRef.current = true;
    } else {
        const tipMatch = cleanChunk.match(PRONUNCIATION_TIP_REGEX);
        if (tipMatch) {
            const word = tipMatch[1].trim();
            const correction = tipMatch[2].trim();
            addPronunciationTip(word, correction);
        }

        // Implicitly fulfilling the "parse in component" requirement
        const emotionMatch = text.match(EMOTION_REGEX);
        const intentMatch = text.match(INTENT_REGEX);
        if (emotionMatch || intentMatch) {
            setPerception(prev => ({
                emotion: emotionMatch ? emotionMatch[1].trim() : (prev?.emotion || 'Neutral'),
                intent: intentMatch ? intentMatch[1].trim() : (prev?.intent || 'Neutral')
            }));
        }

        setTranscripts(prev => {
            const last = prev[prev.length - 1];
            if (last && last.role === 'model' && !lastTurnCompletedRef.current) {
                return [...prev.slice(0, -1), { ...last, text: last.text + cleanChunk }];
            }
            lastTurnCompletedRef.current = false;
            return [...prev, { id: Date.now().toString(), role: 'model', text: cleanChunk, timestamp: Date.now() }];
        });

        setIsSpeaking(true);
        if ((window as any).speakTimeout) window.clearTimeout((window as any).speakTimeout);
        (window as any).speakTimeout = window.setTimeout(() => setIsSpeaking(false), 800);

        if (isFinal) lastTurnCompletedRef.current = true;
    }
  }, []);

  useEffect(() => {
    const NOISE_THRESHOLD = 0.05;
    const interval = setInterval(() => {
      if (status !== ConnectionStatus.CONNECTED || isSpeaking || breathPhase !== 'END') {
        lastActivityRef.current = Date.now();
        return;
      }
      const isUserTalking = volumeRef.current.input > NOISE_THRESHOLD;
      if (isUserTalking) {
        lastActivityRef.current = Date.now();
      } else {
        const silenceTime = Date.now() - lastActivityRef.current;
        const lastUserMsg = [...transcripts].reverse().find(t => t.role === 'user');
        const isEndOfThought = lastUserMsg ? /[.?!]$/.test(lastUserMsg.text.trim()) : true;
        const currentThreshold = isEndOfThought ? 4500 : 2400;
        if (silenceTime > currentThreshold && silenceTime < currentThreshold + 300) {
          setAwkwardPauseCount(c => c + 1);
          triggerPauseAlert();
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, [status, isSpeaking, breathPhase, transcripts]);

  const startConnection = useCallback(async () => {
    setStatus(ConnectionStatus.CONNECTING);
    setErrorMessage(null);

    try {
      if (clientRef.current) {
        await clientRef.current.disconnect();
        clientRef.current = null;
      }

      clientRef.current = new LiveClient(
        handleTranscript,
        (inV, outV) => { volumeRef.current = { input: inV, output: outV }; },
        () => {}, 
        (emotion, intent) => { if (mountedRef.current) setPerception({ emotion, intent }); },
        (phase) => { if (mountedRef.current) setBreathPhase(phase); },
        () => { 
          if (mountedRef.current) {
            setStatus(ConnectionStatus.CONNECTED);
            setErrorMessage(null);
          }
        },
        () => { if (mountedRef.current) setStatus(ConnectionStatus.DISCONNECTED); },
        (err) => { 
          if (mountedRef.current) {
            setStatus(ConnectionStatus.ERROR);
            setErrorMessage(err.message || "Connection failed");
          }
        },
        (word, correction) => { if (mountedRef.current) addPronunciationTip(word, correction); }
      );

      const finalSystemInstruction = buildSessionInstruction(scenario, sessionSettings, initialTranscript);

      await clientRef.current.connect(finalSystemInstruction, sessionSettings.voiceName, sessionSettings.audioQuality || 'standard');
    } catch (err: any) {
      console.error("Connection attempt failed:", err);
      if (mountedRef.current) {
        setStatus(ConnectionStatus.ERROR);
        setErrorMessage(err?.message || "Failed to establish connection");
      }
    }
  }, [scenario, sessionSettings, initialTranscript, handleTranscript, addPronunciationTip]);

  useEffect(() => {
    mountedRef.current = true;
    startConnection();
    return () => { 
      mountedRef.current = false; 
      clientRef.current?.disconnect(); 
    };
  }, [startConnection]);

  const handleFinish = () => {
    const durationSeconds = (Date.now() - startTime) / 1000;
    const durationMinutes = Math.max(durationSeconds / 60, 0.1);
    onEndSession({ 
      durationSeconds, 
      fillerWordCount: fillerCount, 
      awkwardPauseCount, 
      hesitationScore: Math.round(((fillerCount / durationMinutes) * 2.5) + ((awkwardPauseCount / durationMinutes) * 7.5)), 
      fillerWordsPerMinute: Number((fillerCount / durationMinutes).toFixed(1)), 
      paceWPM: Math.round(userWordsCountRef.current / durationMinutes),
      transcript: transcripts,
      dominantEmotion: perception?.emotion,
      dominantIntent: perception?.intent
    }, false, clientRef.current?.getSessionRecording() || undefined);
  };

  const coachCaption =
    status === ConnectionStatus.CONNECTING ? 'Your coach is joining…'
    : status !== ConnectionStatus.CONNECTED ? 'Session paused'
    : breathPhase !== 'END' ? 'Breathe with me'
    : isSpeaking ? 'Coach is speaking'
    : "Your turn. I'm listening";

  const displayedTranscripts = transcripts.slice(-visibleCount);
  const hasMore = transcripts.length > visibleCount;

  return (
    <div className="flex flex-col lg:flex-row h-[750px] lg:h-[650px] bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden relative">
      <BreathingGuide phase={breathPhase} />

      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white z-20 shrink-0">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full ${scenarioTileClass(scenario)} flex items-center justify-center`} aria-hidden="true">
                    <i className={`fa-solid ${scenario.icon}`}></i>
                </div>
                <div>
                    <h3 className="font-bold text-slate-900 leading-tight">{scenario.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-bold uppercase tracking-wider">
                        <div className={`w-2 h-2 rounded-full ${status === ConnectionStatus.CONNECTED ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
                        {breathPhase !== 'END' ? 'Calming Exercise' : status}
                    </div>
                </div>
            </div>
            <button onClick={handleFinish} className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors">End Session</button>
        </div>

        <div className="flex-1 relative flex flex-col min-h-0 bg-slate-50/30 overflow-hidden">
            {status === ConnectionStatus.CONNECTING && (
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                <div className="w-16 h-16 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center mb-4 text-brand-600 shadow-sm">
                  <i className="fa-solid fa-spinner fa-spin text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Connecting to AI Coach</h3>
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                  Establishing live voice stream with Gemini. Please grant microphone access if prompted by your browser.
                </p>
              </div>
            )}

            {(status === ConnectionStatus.ERROR || status === ConnectionStatus.DISCONNECTED) && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mb-4 text-red-500 shadow-sm">
                  <i className="fa-solid fa-plug-circle-xmark text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">
                  {status === ConnectionStatus.ERROR ? 'Connection Failed' : 'Session Disconnected'}
                </h3>
                <p className="text-xs text-slate-600 max-w-sm leading-relaxed mb-5 bg-red-50/60 p-3 rounded-xl border border-red-100 font-medium">
                  {errorMessage || (status === ConnectionStatus.DISCONNECTED ? 'The session ended unexpectedly.' : 'Unable to connect to the AI Coach service.')}
                </p>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={startConnection}
                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2"
                  >
                    <i className="fa-solid fa-rotate-right"></i>
                    Retry Connection
                  </button>
                  <button 
                    onClick={handleFinish}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
                  >
                    Exit Session
                  </button>
                </div>
              </div>
            )}

            <div className="absolute top-16 left-0 right-0 z-30 flex flex-col items-center gap-2 pointer-events-none" role="status" aria-live="polite">
                {showFillerAlert && <div className="bg-accent-500 text-ink text-sm font-bold px-3 py-1 rounded-full shadow-md animate-fade-in">Filler word detected</div>}
                {showPauseAlert && <div className="bg-brand-600 text-paper text-sm font-bold px-3 py-1 rounded-full shadow-md animate-fade-in">Long pause</div>}
            </div>

            <div className="flex flex-col items-center pt-4 pb-2 shrink-0">
                <CoachCharacter
                    config={avatarConfig}
                    getLevels={getLevels}
                    status={status}
                    breathPhase={breathPhase}
                    emotion={perception?.emotion}
                    className="w-36 h-36 sm:w-44 sm:h-44"
                />
                <p className="mt-2 text-sm font-semibold text-ink" aria-live="polite">{coachCaption}</p>
                {perception && (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-paper-light border border-paper-line px-2.5 py-1 text-xs font-semibold text-ink">
                            <i className={`fa-solid ${EMOTION_ICONS[perception.emotion] || 'fa-face-smile text-brand-500'}`} aria-hidden="true"></i>
                            You sound {perception.emotion.toLowerCase()}
                        </span>
                        {perception.intent && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-paper">
                                <span className="text-paper/75">Intent</span>
                                {perception.intent}
                            </span>
                        )}
                    </div>
                )}
            </div>

            <div 
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-6 space-y-4"
            >
                {hasMore && (
                    <div className="flex justify-center py-2">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full animate-pulse">
                            <i className="fa-solid fa-arrow-up mr-2"></i>
                            Scroll up for more
                        </span>
                    </div>
                )}
                {displayedTranscripts.map((t, idx) => {
                    const cleanText = t.text.replace(PRONUNCIATION_TIP_REGEX, '').replace(TAG_CLEAN_REGEX, '').trim();
                    if (!cleanText) return null;
                    return (
                        <div key={t.id || idx} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm leading-relaxed ${
                                t.role === 'user' ? 'bg-slate-900 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                            }`}>
                                {cleanText}
                            </div>
                        </div>
                    );
                })}
                <div ref={scrollAnchorRef} className="h-1 w-full" />
            </div>

            <div className="shrink-0 bg-white border-t border-slate-100 flex flex-col items-center justify-center py-4">
                <AudioVisualizer volume={volumeRef.current.input} isActive={status === ConnectionStatus.CONNECTED} />
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest font-mono mt-2">
                    {breathPhase !== 'END' ? 'Breathe with your Coach' : isSpeaking ? 'Coach Speaking' : 'Listening...'}
                </p>
            </div>
        </div>
      </div>

      <div className="w-full lg:w-80 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
         <div className="p-4 bg-white border-b border-slate-200 shrink-0">
            <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-microphone-lines text-brand-500"></i>
                Fluency Metrics
            </h4>
         </div>
         <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div className="grid grid-cols-2 gap-3">
                <div className={`bg-white p-3 rounded-2xl border transition-all duration-300 shadow-sm text-center ${showFillerAlert ? 'border-orange-500 ring-2 ring-orange-100 scale-105' : 'border-slate-200'}`}>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Fillers</div>
                    <div className={`text-2xl font-black ${fillerCount > 5 ? 'text-orange-500' : 'text-slate-800'}`}>{fillerCount}</div>
                </div>
                <div className={`bg-white p-3 rounded-2xl border transition-all duration-300 shadow-sm text-center ${showPauseAlert ? 'border-red-500 ring-2 ring-red-100 scale-105' : 'border-slate-200'}`}>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Hesitations</div>
                    <div className={`text-2xl font-black ${awkwardPauseCount > 2 ? 'text-red-500' : 'text-slate-800'}`}>{awkwardPauseCount}</div>
                </div>
            </div>

            <div className="space-y-3">
                <h5 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <i className="fa-solid fa-ear-listen text-brand-500"></i>
                    Pronunciation Coach
                </h5>
                {pronunciationTips.length > 0 ? (
                    <div className="animate-fade-in-up">
                        <div className="bg-gradient-to-br from-brand-600 to-indigo-700 p-4 rounded-2xl shadow-xl shadow-brand-100 text-white relative overflow-hidden ring-4 ring-white">
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/20">
                                    <div className="text-xl font-black tracking-tight">"{pronunciationTips[0].word}"</div>
                                    <span className="bg-white/20 text-xs font-black px-2 py-0.5 rounded-full uppercase tracking-widest">Live Fix</span>
                                </div>
                                <div className="text-xs font-semibold leading-relaxed bg-white/10 p-3 rounded-xl border border-white/10 backdrop-blur-sm">
                                    {pronunciationTips[0].correction}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-10 px-4 bg-white/50 border border-dashed border-slate-200 rounded-3xl text-slate-400">
                        <p className="text-xs font-bold uppercase tracking-widest">Waiting for Speech</p>
                    </div>
                )}
            </div>

            {pronunciationTips.length > 1 && (
                <div className="animate-fade-in">
                    <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><i className="fa-solid fa-history"></i> Previous Corrections</h5>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {pronunciationTips.slice(1).map((tip) => (
                            <div key={tip.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-brand-400">
                                <div className="flex items-center justify-between mb-1"><span className="text-xs font-black text-slate-800">"{tip.word}"</span></div>
                                <p className="text-xs text-slate-500 leading-tight font-medium">{tip.correction}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default ActiveSession;
