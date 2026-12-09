
import { Scenario, UserStats, AvatarConfig, LanguageConfig, SessionSettings, Resource } from './types';
import { SCENARIO_BRIEFS } from './services/sessionPrompts';

export const FILLER_WORDS = ['um', 'uh', 'ah', 'hmm', 'er', 'like', 'actually', 'basically'];

export const LANGUAGES: LanguageConfig[] = [
  { id: 'en', name: 'English', nativeName: 'English', greeting: 'Hello', locale: 'en', voiceName: 'Puck' },
  { id: 'es', name: 'Spanish', nativeName: 'Español', greeting: 'Hola', locale: 'es', voiceName: 'Puck' },
  { id: 'fr', name: 'French', nativeName: 'Français', greeting: 'Bonjour', locale: 'fr', voiceName: 'Charon' },
  { id: 'de', name: 'German', nativeName: 'Deutsch', greeting: 'Hallo', locale: 'de', voiceName: 'Fenrir' },
  { id: 'nl', name: 'Dutch', nativeName: 'Nederlands', greeting: 'Hoi', locale: 'nl', voiceName: 'Kore' },
  { id: 'zh', name: 'Chinese', promptName: 'Chinese (Mandarin)', nativeName: '普通话', greeting: '你好', locale: 'zh', voiceName: 'Zephyr' },
  { id: 'ru', name: 'Russian', nativeName: 'Русский', greeting: 'Привет', locale: 'ru', voiceName: 'Puck' },
  { id: 'ar', name: 'Arabic', nativeName: 'العربية', greeting: 'مرحبا', locale: 'ar', voiceName: 'Fenrir' },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'interview',
    title: 'Job interview',
    description: 'Behavioural and role-specific questions, with a debrief at the end.',
    icon: 'briefcase',
    color: 'sky',
    voiceName: 'Fenrir',
    category: 'Professional',
    systemInstruction: SCENARIO_BRIEFS.interview
  },
  {
    id: 'language_tutor',
    title: 'Language tutor',
    description: 'Conversation, grammar and pronunciation in eight languages.',
    icon: 'globe',
    color: 'mint',
    voiceName: 'Puck',
    category: 'Learning',
    systemInstruction: '' // built per session from the chosen language and level (services/sessionPrompts.ts)
  },
  {
    id: 'social',
    title: 'Social confidence',
    description: 'A calming breath, then practise starting a conversation at a party.',
    icon: 'wine',
    color: 'pink',
    voiceName: 'Kore',
    category: 'Social',
    systemInstruction: SCENARIO_BRIEFS.social
  },
  {
    id: 'debate',
    title: 'Fluency booster',
    description: 'A quick, friendly debate to cut hesitation and filler words.',
    icon: 'zap',
    color: 'sun',
    voiceName: 'Zephyr',
    category: 'Fluency',
    systemInstruction: SCENARIO_BRIEFS.debate
  }
];

export const RESOURCES: Resource[] = [
  { id: 'fallback_1', title: 'The art of small talk', type: 'podcast', category: 'Social', duration: '6 min', xp: 15, imageColor: 'pink', icon: 'mic', description: 'Two hosts show how to open, keep and close a friendly chat.' },
  { id: 'fallback_2', title: 'Top 10 tech interview questions', type: 'article', category: 'Professional', duration: '4 min read', xp: 10, imageColor: 'sky', icon: 'file-text', description: 'The questions that come up most, and how to structure your answers.' },
  { id: 'fallback_3', title: 'Intonation and stress', type: 'video', category: 'Language', duration: '5 min', xp: 15, imageColor: 'mint', icon: 'video', description: 'How pitch and stress change what you mean.' },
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
  skinColor: '#eec19a',
  hairStyle: 'curly',
  hairColor: '#1c1410',
  clothingColor: '#f26b4b',
  accessory: 'headset',
  backgroundColor: '#ffd84d',
};

export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500];

export const AVATAR_OPTIONS = {
  skinColors: ['#f8d9bf', '#eec19a', '#d79e72', '#a56b45', '#6b4128'],
  hairColors: ['#1c1410', '#5a3a22', '#a8602b', '#d8a24a', '#8d9aa5'],
  clothingColors: ['#f26b4b', '#6ea8fe', '#ffd84d', '#b08cff', '#8ee0b8'],
  backgroundColors: ['#6ea8fe', '#ffd84d', '#f7a1c0', '#8ee0b8', '#f4876a'],
};

export const PHOTO_COLORS = ['#b08cff', '#6ea8fe', '#8ee0b8', '#f7a1c0', '#ffd84d', '#f4876a'];

export const DEFAULT_COACH_NAME = 'Remy';

// Builder Options
export const VOICE_OPTIONS = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr', 'Aoede'];

export const VOICE_METADATA: Record<string, { gender: 'Male' | 'Female', style: string }> = {
  'Puck': { gender: 'Male', style: 'Neutral, clear' },
  'Charon': { gender: 'Male', style: 'Deep, authoritative' },
  'Kore': { gender: 'Female', style: 'Calm, soothing' },
  'Fenrir': { gender: 'Male', style: 'Energetic, intense' },
  'Zephyr': { gender: 'Female', style: 'Friendly, higher pitch' },
  'Aoede': { gender: 'Female', style: 'Professional, elegant' },
};

export const getVoiceMetadata = (voiceName: string) => {
  return VOICE_METADATA[voiceName] || { gender: 'Male', style: 'Neutral' };
};

export const SCENARIO_ICONS = ['briefcase', 'globe', 'wine', 'zap', 'book', 'heart', 'send', 'code', 'gavel', 'stethoscope', 'user', 'message', 'coffee'];

// Session Settings
export const DIFFICULTY_OPTIONS = [
  { id: 'beginner', label: 'Beginner', description: 'Simple words, slower pace, helpful tips.' },
  { id: 'intermediate', label: 'Intermediate', description: 'Natural conversation, standard vocabulary.' },
  { id: 'advanced', label: 'Advanced', description: 'Complex topics, fast pace, strict feedback.' },
];

export const SPEED_OPTIONS = [
  { id: 'slow', label: 'Slow 0.8×' },
  { id: 'normal', label: 'Normal 1.0×' },
  { id: 'fast', label: 'Fast 1.2×' },
];

export const DEFAULT_SESSION_SETTINGS: SessionSettings = {
  difficulty: 'intermediate',
  speed: 'normal',
  voiceName: 'Puck',
  language: 'English',
  audioQuality: 'standard',
};
