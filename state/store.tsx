import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AvatarConfig,
  Friend,
  Preferences,
  Resource,
  Scenario,
  SessionHistoryItem,
  SessionReport,
  SessionSettings,
  TranscriptItem,
  User,
  UserStats,
} from '../types';
import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_COACH_NAME,
  DEFAULT_SESSION_SETTINGS,
  DEFAULT_USER_STATS,
  LEVEL_THRESHOLDS,
  PHOTO_COLORS,
  RESOURCES as FALLBACK_RESOURCES,
  SCENARIOS,
} from '../constants';
import { fetchDailyRecommendations, generateResourceContent, regenerateResourceAudio } from '../services/resourceGenerator';
import { generateSessionAnalysis } from '../services/feedbackEngine';
import { navigate } from './router';

const KEYS = {
  user: 'willflow_user',
  db: 'willflow_users_db',
  avatar: 'willflow_avatar',
  scenarios: 'willflow_custom_scenarios',
  prefs: 'willflow_prefs',
};

export const DEFAULT_PREFS: Preferences = {
  theme: 'system',
  reduceMotion: false,
  showLiveMetrics: true,
  dailyReminder: true,
  captionsByDefault: true,
  saveRecordings: true,
  coachName: DEFAULT_COACH_NAME,
  photoColor: PHOTO_COLORS[0],
};

const readJSON = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: keep working in memory.
  }
};

export const todayKey = () => new Date().toDateString();

/** XP needed for the current level, the next one, and progress between them. */
export const levelProgress = (stats: UserStats) => {
  const base = LEVEL_THRESHOLDS[stats.level - 1] ?? 0;
  const next = LEVEL_THRESHOLDS[stats.level] ?? base + 1000;
  const pct = Math.min(100, Math.max(0, ((stats.xp - base) / (next - base)) * 100));
  return { base, next, pct, toNext: Math.max(0, next - stats.xp) };
};

const dayDiff = (a: Date, b: Date) => {
  const da = new Date(a.toDateString()).getTime();
  const db = new Date(b.toDateString()).getTime();
  return Math.round((da - db) / 86_400_000);
};

/** The streak as it stands today: it lapses when a whole day was missed. */
export const currentStreak = (stats: UserStats) => {
  if (!stats.lastSessionDate) return 0;
  return dayDiff(new Date(), new Date(stats.lastSessionDate)) <= 1 ? stats.streak : 0;
};

export const practisedToday = (stats: UserStats) =>
  !!stats.lastSessionDate && new Date(stats.lastSessionDate).toDateString() === todayKey();

export interface ActiveSessionState {
  scenario: Scenario;
  settings: SessionSettings;
  initialTranscript?: TranscriptItem[];
  /** The saved history item this session continues, replaced when it ends. */
  resumeFromId?: string;
  startedAt: number;
}

export interface LastResult {
  historyId: string;
  xp: number;
  leveledUp: boolean;
  audio?: Blob;
  suggestions: Scenario[];
}

interface StoreValue {
  user: User | null;
  stats: UserStats;
  avatar: AvatarConfig;
  prefs: Preferences;
  customScenarios: Scenario[];
  scenarios: Scenario[];
  resources: Resource[];
  resourcesLoading: boolean;
  completedResources: string[];
  activeSession: ActiveSessionState | null;
  lastResult: LastResult | null;
  isDark: boolean;

  signIn: (user: User) => void;
  signOut: () => void;
  deleteAccount: () => void;
  setAvatar: (config: AvatarConfig) => void;
  setPrefs: (patch: Partial<Preferences>) => void;
  saveScenario: (scenario: Scenario) => void;
  deleteScenario: (id: string) => void;
  findScenario: (id: string) => Scenario | undefined;
  startSession: (scenario: Scenario, settings: SessionSettings) => void;
  quickStart: () => void;
  resumeSession: (item: SessionHistoryItem) => void;
  finishSession: (report: SessionReport, saved: boolean, audio?: Blob) => void;
  abandonSession: () => void;
  retryAnalysis: (historyId: string) => void;
  loadResource: (id: string) => Promise<Resource | undefined>;
  completeResource: (id: string) => void;
  addFriend: (name: string) => void;
  /** Change the name or email; returns an error message, or null when saved. */
  updateDetails: (name: string, email: string) => string | null;
}

const StoreContext = createContext<StoreValue | null>(null);

export const useStore = () => {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside <StoreProvider>');
  return value;
};

/** Removes object URLs, which do not survive a reload, before caching resources. */
const cacheable = (list: Resource[]) =>
  list.map((r) => (r.content?.audioUrl?.startsWith('blob:') ? { ...r, content: { ...r.content, audioUrl: undefined } } : r));

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = readJSON<User | null>(KEYS.user, null);
    if (!saved) return null;
    return { ...saved, friends: saved.friends || [], history: saved.history || [], stats: saved.stats || DEFAULT_USER_STATS };
  });
  const [avatar, setAvatarState] = useState<AvatarConfig>(() => ({ ...DEFAULT_AVATAR_CONFIG, ...readJSON(KEYS.avatar, {}) }));
  const [prefs, setPrefsState] = useState<Preferences>(() => ({ ...DEFAULT_PREFS, ...readJSON(KEYS.prefs, {}) }));
  const [customScenarios, setCustomScenarios] = useState<Scenario[]>(() => readJSON(KEYS.scenarios, []));
  const [resources, setResources] = useState<Resource[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [completedResources, setCompletedResources] = useState<string[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(null);
  const [lastResult, setLastResult] = useState<LastResult | null>(null);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);

  const stats = user?.stats || DEFAULT_USER_STATS;
  const scenarios = useMemo(() => [...SCENARIOS, ...customScenarios], [customScenarios]);

  // Persist the user, and keep the simulated accounts database in step.
  useEffect(() => {
    if (!user) return;
    writeJSON(KEYS.user, user);
    const db = readJSON<any[]>(KEYS.db, []);
    const i = db.findIndex((u) => u.id === user.id);
    if (i >= 0) {
      db[i] = { ...db[i], ...user };
      writeJSON(KEYS.db, db);
    }
  }, [user]);
  useEffect(() => writeJSON(KEYS.avatar, avatar), [avatar]);
  useEffect(() => writeJSON(KEYS.prefs, prefs), [prefs]);
  useEffect(() => writeJSON(KEYS.scenarios, customScenarios), [customScenarios]);

  // Theme and motion classes on <html>.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const isDark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('reduce-motion', prefs.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#14131f' : '#f8f7ff');
  }, [isDark, prefs.reduceMotion]);

  // Daily resources, generated once a day and cached.
  const resourceKey = user ? `willflow_resources_${user.id}_${todayKey()}` : '';
  const doneKey = user ? `willflow_resources_done_${user.id}_${todayKey()}` : '';
  useEffect(() => {
    if (!user) return;
    setCompletedResources(readJSON(doneKey, []));
    const cached = readJSON<Resource[] | null>(resourceKey, null);
    if (cached && cached.length) {
      setResources(cached);
      return;
    }
    let cancelled = false;
    setResourcesLoading(true);
    setResources(FALLBACK_RESOURCES);
    fetchDailyRecommendations(user.stats, user.history || [])
      .then((list) => {
        if (cancelled) return;
        const next = list.length ? list : FALLBACK_RESOURCES;
        setResources(next);
        if (list.length) writeJSON(resourceKey, cacheable(next));
      })
      .catch(() => !cancelled && setResources(FALLBACK_RESOURCES))
      .finally(() => !cancelled && setResourcesLoading(false));
    return () => {
      cancelled = true;
    };
    // Regenerate when the user or their level changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.stats.level]);

  const resourcesRef = useRef(resources);
  resourcesRef.current = resources;

  const loadResource = useCallback(
    async (id: string) => {
      const found = resourcesRef.current.find((r) => r.id === id);
      if (!found) return undefined;
      let updated: Resource | undefined;
      if (!found.content) {
        const content = await generateResourceContent(found);
        updated = { ...found, content };
      } else if (found.type !== 'article' && !found.content.audioUrl && found.content.text) {
        const audioUrl = await regenerateResourceAudio(found);
        updated = { ...found, content: { ...found.content, audioUrl } };
      }
      if (!updated) return found;
      const next = resourcesRef.current.map((r) => (r.id === id ? updated! : r));
      setResources(next);
      if (resourceKey) writeJSON(resourceKey, cacheable(next));
      return updated;
    },
    [resourceKey],
  );

  const addXP = useCallback((amount: number, sessionDone: boolean, history?: SessionHistoryItem[]) => {
    setUser((prev) => {
      if (!prev) return prev;
      const s = prev.stats;
      const xp = s.xp + amount;
      let level = s.level;
      while (level < LEVEL_THRESHOLDS.length && xp >= LEVEL_THRESHOLDS[level]) level++;

      let streak = s.streak;
      let lastSessionDate = s.lastSessionDate;
      let sessionsCompleted = s.sessionsCompleted;
      if (sessionDone) {
        const last = s.lastSessionDate ? new Date(s.lastSessionDate) : null;
        const diff = last ? dayDiff(new Date(), last) : null;
        if (diff === null) streak = 1;
        else if (diff === 1) streak = s.streak + 1;
        else if (diff > 1) streak = 1;
        else if (streak === 0) streak = 1;
        lastSessionDate = new Date().toISOString();
        sessionsCompleted += 1;
      }
      return {
        ...prev,
        history: history ?? prev.history,
        stats: { xp, level, streak, lastSessionDate, sessionsCompleted },
      };
    });
  }, []);

  const completeResource = useCallback(
    (id: string) => {
      if (completedResources.includes(id)) return;
      const r = resourcesRef.current.find((x) => x.id === id);
      if (!r) return;
      const next = [...completedResources, id];
      setCompletedResources(next);
      writeJSON(doneKey, next);
      addXP(r.xp, false);
    },
    [completedResources, doneKey, addXP],
  );

  const signIn = useCallback((u: User) => {
    setUser({ ...u, friends: u.friends || [], history: u.history || [], stats: u.stats || DEFAULT_USER_STATS });
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(KEYS.user);
    setUser(null);
    setActiveSession(null);
    setLastResult(null);
    setResources([]);
    navigate('/login', { replace: true });
  }, []);

  const deleteAccount = useCallback(() => {
    if (user) {
      const db = readJSON<any[]>(KEYS.db, []).filter((u) => u.id !== user.id);
      writeJSON(KEYS.db, db);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(`willflow_resources_`) && k.includes(user.id)) localStorage.removeItem(k);
      }
    }
    [KEYS.user, KEYS.avatar, KEYS.scenarios, KEYS.prefs].forEach((k) => localStorage.removeItem(k));
    setUser(null);
    setAvatarState(DEFAULT_AVATAR_CONFIG);
    setCustomScenarios([]);
    setPrefsState(DEFAULT_PREFS);
    navigate('/', { replace: true });
  }, [user]);

  const setPrefs = useCallback((patch: Partial<Preferences>) => setPrefsState((p) => ({ ...p, ...patch })), []);

  const saveScenario = useCallback((s: Scenario) => {
    setCustomScenarios((prev) => (prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [...prev, s]));
  }, []);
  const deleteScenario = useCallback((id: string) => setCustomScenarios((prev) => prev.filter((s) => s.id !== id)), []);

  const findScenario = useCallback((id: string) => scenarios.find((s) => s.id === id), [scenarios]);

  const startSession = useCallback(
    (scenario: Scenario, settings: SessionSettings) => {
      setPrefs({ lastSettings: settings });
      setActiveSession({ scenario, settings, startedAt: Date.now() });
      setLastResult(null);
      navigate('/session');
    },
    [setPrefs],
  );

  const quickStart = useCallback(() => {
    const debate = SCENARIOS.find((s) => s.id === 'debate')!;
    setActiveSession({
      scenario: debate,
      settings: { ...DEFAULT_SESSION_SETTINGS, ...(prefs.lastSettings || {}), difficulty: prefs.lastSettings?.difficulty || 'beginner', customSystemInstruction: undefined },
      startedAt: Date.now(),
    });
    setLastResult(null);
    navigate('/session');
  }, [prefs.lastSettings]);

  const resumeSession = useCallback(
    (item: SessionHistoryItem) => {
      let scenario = scenarios.find((s) => s.id === item.scenarioId);
      if (!scenario && item.scenarioId.startsWith('language_')) {
        scenario = {
          id: item.scenarioId,
          title: item.scenarioTitle,
          description: 'Resumed language session',
          icon: 'globe',
          color: 'mint',
          category: 'Learning',
          voiceName: 'Puck',
          systemInstruction: '',
        };
      }
      if (!scenario) return;
      setActiveSession({
        scenario,
        settings: item.settings,
        initialTranscript: item.report.transcript,
        resumeFromId: item.status === 'saved' ? item.id : undefined,
        startedAt: Date.now(),
      });
      setLastResult(null);
      navigate('/session');
    },
    [scenarios],
  );

  const calculateSuggestions = useCallback(
    (done: Scenario) => {
      const map: Record<string, string[]> = {
        Professional: ['debate', 'social'],
        Social: ['interview', 'debate'],
        Fluency: ['interview', 'social'],
        Learning: ['social', 'debate'],
      };
      const ids = map[done.category || 'Professional'] || ['social', 'debate'];
      let list = scenarios.filter((s) => s.id !== done.id && ids.includes(s.id));
      if (list.length < 2) {
        const others = scenarios.filter((s) => s.id !== done.id && !list.some((x) => x.id === s.id));
        list = [...list, ...others.slice(0, 2 - list.length)];
      }
      return list.slice(0, 3);
    },
    [scenarios],
  );

  const runAnalysis = useCallback((historyId: string, transcript: TranscriptItem[], title: string) => {
    const patch = (p: Partial<SessionReport>) =>
      setUser((prev) =>
        prev
          ? {
              ...prev,
              history: prev.history.map((h) => (h.id === historyId ? { ...h, report: { ...h.report, ...p } } : h)),
            }
          : prev,
      );
    patch({ analysisStatus: 'pending' });
    generateSessionAnalysis(transcript, title)
      .then((result) => patch({ ...result, analysisStatus: 'done' }))
      .catch(() => patch({ analysisStatus: 'failed' }));
  }, []);

  const retryAnalysis = useCallback(
    (historyId: string) => {
      const item = user?.history.find((h) => h.id === historyId);
      if (item) runAnalysis(historyId, item.report.transcript, item.scenarioTitle);
    },
    [user, runAnalysis],
  );

  const finishSession = useCallback(
    (report: SessionReport, saved: boolean, audio?: Blob) => {
      const session = activeSession;
      if (!session || !user) {
        setActiveSession(null);
        navigate('/home', { replace: true });
        return;
      }
      const { scenario, settings, resumeFromId } = session;
      const item: SessionHistoryItem = {
        id: Date.now().toString(),
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        scenarioIcon: scenario.icon,
        scenarioColor: scenario.color,
        scenarioCategory: scenario.category,
        isCustomScenario: scenario.isCustom,
        date: new Date().toISOString(),
        durationSeconds: report.durationSeconds,
        settings,
        report: saved ? report : { ...report, analysisStatus: 'pending' },
        status: saved ? 'saved' : 'completed',
      };
      const history = [item, ...user.history.filter((h) => h.id !== resumeFromId)];
      setActiveSession(null);

      if (saved) {
        setUser((prev) => (prev ? { ...prev, history } : prev));
        navigate('/progress/history', { replace: true });
        return;
      }

      let xp = Math.floor((report.durationSeconds / 60) * 10) + 50;
      if (report.dominantEmotion === 'Confident' || report.dominantEmotion === 'Excited') xp += 20;
      const nextXP = user.stats.xp + xp;
      const leveledUp = user.stats.level < LEVEL_THRESHOLDS.length && nextXP >= LEVEL_THRESHOLDS[user.stats.level];
      addXP(xp, true, history);
      setLastResult({
        historyId: item.id,
        xp,
        leveledUp,
        audio: prefs.saveRecordings ? audio : undefined,
        suggestions: calculateSuggestions(scenario),
      });
      runAnalysis(item.id, report.transcript, scenario.title);
      navigate('/results', { replace: true });
    },
    [activeSession, user, addXP, calculateSuggestions, runAnalysis, prefs.saveRecordings],
  );

  const abandonSession = useCallback(() => {
    setActiveSession(null);
  }, []);

  const addFriend = useCallback((name: string) => {
    const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    const level = Math.floor(Math.random() * 5) + 1;
    const friend: Friend = {
      id: Date.now().toString(),
      name,
      level,
      xp: LEVEL_THRESHOLDS[level - 1] + Math.floor(Math.random() * 90),
      isOnline: Math.random() > 0.5,
      lastActive: 'Today',
      avatarConfig: {
        ...DEFAULT_AVATAR_CONFIG,
        skinColor: pick(AVATAR_OPTIONS.skinColors),
        hairColor: pick(AVATAR_OPTIONS.hairColors),
        clothingColor: pick(AVATAR_OPTIONS.clothingColors),
        backgroundColor: pick(AVATAR_OPTIONS.backgroundColors),
        hairStyle: pick(['short', 'long', 'bun', 'spiky', 'curly'] as const),
        accessory: 'none',
      },
    };
    setUser((prev) => (prev ? { ...prev, friends: [...prev.friends, friend] } : prev));
  }, []);

  const updateDetails = useCallback(
    (name: string, email: string) => {
      if (!user) return 'You are not signed in.';
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName) return 'Add your name.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) return 'Enter a valid email.';
      const db = readJSON<any[]>(KEYS.db, []);
      if (db.some((u) => u.id !== user.id && String(u.email).toLowerCase() === cleanEmail)) return 'Another account already uses this email.';
      setUser((prev) => (prev ? { ...prev, name: cleanName, email: cleanEmail } : prev));
      return null;
    },
    [user],
  );

  const value: StoreValue = {
    user,
    stats,
    avatar,
    prefs,
    customScenarios,
    scenarios,
    resources,
    resourcesLoading,
    completedResources,
    activeSession,
    lastResult,
    isDark,
    signIn,
    signOut,
    deleteAccount,
    setAvatar: setAvatarState,
    setPrefs,
    saveScenario,
    deleteScenario,
    findScenario,
    startSession,
    quickStart,
    resumeSession,
    finishSession,
    abandonSession,
    retryAnalysis,
    loadResource,
    completeResource,
    addFriend,
    updateDetails,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};
