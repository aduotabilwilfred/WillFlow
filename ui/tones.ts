import { Scenario } from '../types';

/**
 * Five pastel fills carry meaning across the app:
 * sky = professional, mint = language, pink = social, sun = fluency drill, grape = custom.
 * Text on every fill is dark ink, in both themes.
 */
export type Tone = 'sky' | 'mint' | 'pink' | 'sun' | 'grape' | 'coral';

export const TONES: Tone[] = ['sky', 'mint', 'pink', 'sun', 'grape'];

export const TONE_NAME: Record<Tone, string> = {
  sky: 'Sky',
  mint: 'Mint',
  pink: 'Pink',
  sun: 'Sun',
  grape: 'Grape',
  coral: 'Coral',
};

export const toneClass = (tone: Tone) => `f-${tone}`;

const isTone = (value: string): value is Tone => ['sky', 'mint', 'pink', 'sun', 'grape', 'coral'].includes(value);

const CATEGORY_TONE: Record<NonNullable<Scenario['category']>, Tone> = {
  Professional: 'sky',
  Learning: 'mint',
  Social: 'pink',
  Fluency: 'sun',
};

/** Colours saved by older versions of the app. */
const legacyTone = (color: string): Tone => {
  if (color === 'blue' || /(blue|indigo|cyan|sky)/.test(color)) return 'sky';
  if (color === 'orange' || /(orange|amber|yellow)/.test(color)) return 'sun';
  if (color === 'paper' || /(pink|rose|red)/.test(color)) return 'pink';
  if (/(green|emerald|teal|lime)/.test(color)) return 'mint';
  return 'grape';
};

export const scenarioTone = (s: Pick<Scenario, 'color' | 'category' | 'isCustom'>): Tone => {
  if (s.color && isTone(s.color)) return s.color;
  if (s.category && !s.isCustom) return CATEGORY_TONE[s.category];
  if (s.isCustom && !s.color) return 'grape';
  return legacyTone(s.color || '');
};

export const CATEGORY_LABEL: Record<NonNullable<Scenario['category']>, string> = {
  Professional: 'Professional',
  Learning: 'Language',
  Social: 'Social',
  Fluency: 'Fluency drill',
};

export const scenarioLabel = (s: Pick<Scenario, 'category' | 'isCustom'>) =>
  s.isCustom ? 'Custom' : s.category ? CATEGORY_LABEL[s.category] : 'Practice';

/** Tone for a free-text resource category, or a saved tone name. */
export const resourceTone = (value: string): Tone => (isTone(value) ? value : legacyTone(value));
