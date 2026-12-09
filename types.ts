
export interface Scenario {
  id: string;
  title: string;
  description: string;
  icon: string;
  systemInstruction: string;
  voiceName: string;
  color: string;
  isCustom?: boolean;
  category?: 'Professional' | 'Social' | 'Learning' | 'Fluency';
}

export interface LanguageConfig {
  id: string;
  name: string;
  /** The language's name in itself, e.g. "Español". */
  nativeName: string;
  /** A short greeting in the language, shown large on the language card. */
  greeting: string;
  /** BCP 47 tag for the greeting, so screen readers and fonts treat it correctly. */
  locale: string;
  voiceName: string;
  promptName?: string;
}

export interface TranscriptItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  sources?: { title: string; uri: string }[];
}

export enum ConnectionStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
}

export interface FeedbackMetric {
  category: string;
  score: number;
  tip: string;
}

export interface AvatarConfig {
  gender: 'male' | 'female';
  skinColor: string;
  hairStyle: 'short' | 'long' | 'bun' | 'bald' | 'spiky' | 'curly';
  hairColor: string;
  clothingColor: string;
  accessory: 'none' | 'glasses' | 'headset';
  backgroundColor: string;
}

export interface Friend {
  id: string;
  name: string;
  avatarConfig: AvatarConfig;
  isOnline: boolean;
  lastActive: string;
  level: number;
  xp: number;
}

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type SpeedLevel = 'slow' | 'normal' | 'fast';
export type AudioQuality = 'standard' | 'studio';

export interface SessionSettings {
  difficulty: DifficultyLevel;
  speed: SpeedLevel;
  voiceName: string;
  language: string;
  audioQuality?: AudioQuality;
  customSystemInstruction?: string;
}

export interface GrammarCorrection {
  original: string;
  correction: string;
  explanation: string;
}

export interface SessionReport {
  durationSeconds: number;
  fillerWordCount: number;
  awkwardPauseCount: number;
  hesitationScore: number;
  fillerWordsPerMinute: number;
  transcript: TranscriptItem[]; 
  dominantEmotion?: string;
  dominantIntent?: string;
  grammarCorrections?: GrammarCorrection[];
  fluencyScore?: number;
  vocabularyScore?: number;
  paceWPM?: number;
  confidenceTips?: string[];
  /** 'pending' while the AI analysis runs after a session, 'failed' if it could not run. */
  analysisStatus?: 'pending' | 'done' | 'failed';
  pronunciationTips?: { word: string; correction: string }[];
}

export interface SessionHistoryItem {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  scenarioIcon?: string;
  scenarioColor?: string;
  scenarioCategory?: Scenario['category'];
  isCustomScenario?: boolean;
  date: string;
  durationSeconds: number;
  settings: SessionSettings;
  report: SessionReport;
  status?: 'completed' | 'saved';
}

export interface UserStats {
  xp: number;
  level: number;
  streak: number;
  sessionsCompleted: number;
  lastSessionDate: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  friends: Friend[];
  stats: UserStats;
  history: SessionHistoryItem[];
}

export interface Resource {
  id: string;
  title: string;
  type: 'video' | 'article' | 'podcast';
  category: string;
  duration: string;
  xp: number;
  imageColor: string;
  icon: string;
  description?: string;
  isGenerated?: boolean;
  content?: {
    text?: string;
    audioUrl?: string;
    imageUrl?: string;
  };
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type PracticeGoal = 'interview' | 'language' | 'social' | 'fluency';

/** Settings the user changes in Profile, plus a few remembered choices. */
export interface Preferences {
  theme: ThemePreference;
  reduceMotion: boolean;
  showLiveMetrics: boolean;
  dailyReminder: boolean;
  captionsByDefault: boolean;
  saveRecordings: boolean;
  /** The name the user gave their coach. */
  coachName: string;
  /** Fill colour of the user's profile photo (a letter on a colour). */
  photoColor: string;
  goal?: PracticeGoal;
  /** The last session settings, reused as smart defaults on the setup screen. */
  lastSettings?: SessionSettings;
}
