
import { Scenario, UserStats, AvatarConfig, LanguageConfig, SessionSettings, Resource } from './types';
import { SCENARIO_BRIEFS } from './services/sessionPrompts';

export const FILLER_WORDS = ['um', 'uh', 'ah', 'hmm', 'er', 'like', 'actually', 'basically'];

export const LANGUAGES: LanguageConfig[] = [
  { id: 'en', name: 'English', nativeName: 'English', greeting: 'Hello', locale: 'en', voiceName: 'Puck' },
  { id: 'es', name: 'Spanish', nativeName: 'Español', greeting: 'Hola', locale: 'es', voiceName: 'Puck' },
  { id: 'fr', name: 'French', nativeName: 'Français', greeting: 'Bonjour', locale: 'fr', voiceName: 'Charon' },
  { id: 'de', name: 'German', nativeName: 'Deutsch', greeting: 'Hallo', locale: 'de', voiceName: 'Fenrir' },
  { id: 'nl', name: 'Dutch', nativeName: 'Nederlands', greeting: 'Hoi', locale: 'nl', voiceName: 'Kore' },
  { id: 'zh', name: 'Chinese', promptName: 'Chinese (Mandarin)', nativeName: '中文', greeting: '你好', locale: 'zh', voiceName: 'Zephyr' },
  { id: 'ru', name: 'Russian', nativeName: 'Русский', greeting: 'Привет', locale: 'ru', voiceName: 'Puck' },
  { id: 'ar', name: 'Arabic', nativeName: 'العربية', greeting: 'مرحبا', locale: 'ar', voiceName: 'Fenrir' },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'interview',
    title: 'Job Interview',
    description: 'Practise behavioural and role-specific questions for the job you want, with a debrief at the end.',
    icon: 'fa-briefcase',
    color: 'blue',
    voiceName: 'Fenrir',
    category: 'Professional',
    systemInstruction: SCENARIO_BRIEFS.interview
  },
  {
    id: 'language_tutor',
    title: 'Language Tutor',
    description: 'Conversation, grammar and pronunciation practice in eight languages, at your level.',
    icon: 'fa-language',
    color: 'orange',
    voiceName: 'Puck',
    category: 'Learning',
    systemInstruction: '' // built per session from the chosen language and level (services/sessionPrompts.ts)
  },
  {
    id: 'social',
    title: 'Social Confidence',
    description: 'Calm your nerves with a breathing exercise, then practise starting a conversation at a party.',
    icon: 'fa-glass-cheers',
    color: 'paper',
    voiceName: 'Kore',
    category: 'Social',
    systemInstruction: SCENARIO_BRIEFS.social
  },
  {
    id: 'debate',
    title: 'Fluency Booster',
    description: 'A fast, friendly debate to cut hesitation and filler words.',
    icon: 'fa-bolt',
    color: 'ink',
    voiceName: 'Zephyr',
    category: 'Fluency',
    systemInstruction: SCENARIO_BRIEFS.debate
  }
];

export const RESOURCES: Resource[] = [
  { id: '1', title: 'The Art of Small Talk', type: 'video', category: 'Social', duration: '5 min', xp: 50, imageColor: 'bg-purple-500', icon: 'fa-play' },
  { id: '2', title: 'Top 10 Tech Interview Questions', type: 'article', category: 'Career', duration: '3 min', xp: 30, imageColor: 'bg-blue-500', icon: 'fa-newspaper' },
  { id: '3', title: 'Intonation & Stress', type: 'podcast', category: 'Fluency', duration: '12 min', xp: 80, imageColor: 'bg-orange-500', icon: 'fa-headphones' },
  { id: '4', title: 'Body Language Basics', type: 'video', category: 'Confidence', duration: '8 min', xp: 60, imageColor: 'bg-teal-500', icon: 'fa-play' },
];

export const AUDIO_SAMPLE_RATE_INPUT = 16000;
export const AUDIO_SAMPLE_RATE_OUTPUT = 24000;

export const DEFAULT_USER_STATS: UserStats = {
  xp: 0,
  level: 1,
  streak: 0,
  sessionsCompleted: 0,
  lastSessionDate: null,
};

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  gender: 'male',
  skinColor: '#FFD1A9',
  hairStyle: 'short',
  hairColor: '#4A3B2C',
  clothingColor: '#3B82F6',
  accessory: 'none',
  backgroundColor: '#EFF6FF',
};

export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500];

export const AVATAR_OPTIONS = {
  skinColors: ['#FFD1A9', '#E0AC69', '#9F7965', '#5C4033', '#F5CBA7'],
  hairColors: ['#4A3B2C', '#000000', '#D4AF37', '#8D2B0B', '#607D8B'],
  clothingColors: ['#3B82F6', '#EF4444', '#10B981', '#8B5CF6', '#F59E0B'],
  backgroundColors: ['#EFF6FF', '#F0FDF4', '#FAF5FF', '#FFFBEB', '#FEF2F2'],
};

// Builder Options
export const VOICE_OPTIONS = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr', 'Aoede'];

export const VOICE_METADATA: Record<string, { gender: 'Male' | 'Female', style: string }> = {
  'Puck': { gender: 'Male', style: 'Neutral, Clear' },
  'Charon': { gender: 'Male', style: 'Deep, Authoritative' },
  'Kore': { gender: 'Female', style: 'Calm, Soothing' },
  'Fenrir': { gender: 'Male', style: 'Energetic, Intense' },
  'Zephyr': { gender: 'Female', style: 'Friendly, Higher Pitch' },
  'Aoede': { gender: 'Female', style: 'Professional, Elegant' },
};

export const getVoiceMetadata = (voiceName: string) => {
  return VOICE_METADATA[voiceName] || { gender: 'Male', style: 'Neutral' };
};

export const SCENARIO_ICONS = ['fa-briefcase', 'fa-language', 'fa-glass-cheers', 'fa-bolt', 'fa-book', 'fa-heart', 'fa-plane', 'fa-code', 'fa-gavel', 'fa-stethoscope', 'fa-user-tie', 'fa-comment-dots', 'fa-coffee'];

// Session Settings
export const DIFFICULTY_OPTIONS = [
  { id: 'beginner', label: 'Beginner', description: 'Simple words, slower pace, helpful tips.' },
  { id: 'intermediate', label: 'Intermediate', description: 'Natural conversation, standard vocabulary.' },
  { id: 'advanced', label: 'Advanced', description: 'Complex topics, fast pace, strict feedback.' },
];

export const SPEED_OPTIONS = [
  { id: 'slow', label: 'Slow', icon: 'fa-person-walking', desc: '0.8x Speed' },
  { id: 'normal', label: 'Normal', icon: 'fa-person', desc: '1.0x Speed' },
  { id: 'fast', label: 'Fast', icon: 'fa-person-running', desc: '1.2x Speed' },
];

export const DEFAULT_SESSION_SETTINGS: SessionSettings = {
  difficulty: 'intermediate',
  speed: 'normal',
  voiceName: 'Puck',
  language: 'English',
};
