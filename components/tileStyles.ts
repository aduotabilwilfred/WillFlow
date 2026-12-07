import { Scenario } from '../types';

/**
 * Scenario and language tiles use four tones from the Wada 151 palette instead of
 * one arbitrary Tailwind colour per item. The tone follows the scenario's category,
 * so colour carries meaning: blue = professional, orange = learning,
 * sulphur = social, ink = fluency drills.
 */
export type TileTone = 'blue' | 'orange' | 'paper' | 'ink';

export const TILE_TONES: Record<TileTone, { tile: string; label: string; name: string }> = {
  blue: { tile: 'bg-brand-600 text-paper', label: 'text-brand-700', name: 'Blue' },
  orange: { tile: 'bg-accent-500 text-ink', label: 'text-ink', name: 'Orange' },
  paper: { tile: 'bg-paper text-brand-700 ring-1 ring-inset ring-paper-line', label: 'text-brand-700', name: 'Sulphur' },
  ink: { tile: 'bg-ink text-accent-500', label: 'text-ink', name: 'Ink' },
};

export const TONE_ORDER: TileTone[] = ['blue', 'orange', 'paper', 'ink'];

const CATEGORY_TONE: Record<NonNullable<Scenario['category']>, TileTone> = {
  Professional: 'blue',
  Learning: 'orange',
  Social: 'paper',
  Fluency: 'ink',
};

export const CATEGORY_LABEL: Record<NonNullable<Scenario['category']>, string> = {
  Professional: 'Professional',
  Learning: 'Language',
  Social: 'Social',
  Fluency: 'Fluency drill',
};

/** Custom scenarios saved before the redesign stored a Tailwind class such as "bg-red-500". */
const legacyColorTone = (color: string): TileTone => {
  if (/(orange|amber|yellow|red|pink|rose)/.test(color)) return 'orange';
  if (/(slate|gray|zinc|neutral|stone|black)/.test(color)) return 'ink';
  if (/(green|emerald|teal|lime)/.test(color)) return 'paper';
  return 'blue';
};

export const isTileTone = (value: string): value is TileTone => value in TILE_TONES;

export const scenarioTone = (scenario: Pick<Scenario, 'category' | 'color' | 'isCustom'>): TileTone => {
  if (isTileTone(scenario.color)) return scenario.color;
  if (scenario.category && !scenario.isCustom) return CATEGORY_TONE[scenario.category];
  return legacyColorTone(scenario.color || '');
};

export const scenarioTileClass = (scenario: Pick<Scenario, 'category' | 'color' | 'isCustom'>): string =>
  TILE_TONES[scenarioTone(scenario)].tile;

export const scenarioLabel = (scenario: Pick<Scenario, 'category' | 'isCustom'>): string =>
  scenario.isCustom ? 'Custom' : scenario.category ? CATEGORY_LABEL[scenario.category] : 'Practice';
