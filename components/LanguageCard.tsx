import React from 'react';
import { LanguageConfig } from '../types';

interface LanguageCardProps {
  language: LanguageConfig;
  onClick: (language: LanguageConfig) => void;
  /** When set, the card acts as a toggle in a picker. */
  selected?: boolean;
  /** "compact" for the picker inside session setup, "large" for a full language menu. */
  size?: 'compact' | 'large';
}

/**
 * A language is shown by how it says hello, in its own script, instead of a
 * national stereotype icon. Selected = blue tile; otherwise a paper card.
 */
const LanguageCard: React.FC<LanguageCardProps> = ({ language, onClick, selected, size = 'compact' }) => {
  const isLarge = size === 'large';
  const showsNativeName = language.nativeName !== language.name;

  return (
    <button
      type="button"
      onClick={() => onClick(language)}
      aria-pressed={selected === undefined ? undefined : selected}
      className={`group relative flex flex-col items-start text-left rounded-2xl border transition-all duration-200 ${
        isLarge ? 'p-5 min-h-[9.5rem]' : 'p-3 sm:p-4 min-h-[6.5rem]'
      } ${
        selected
          ? 'bg-brand-600 border-brand-600 text-paper shadow-md'
          : 'bg-paper-light border-paper-line text-ink hover:border-brand-300 hover:shadow-sm'
      }`}
    >
      {selected && (
        <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-accent-500 text-ink flex items-center justify-center text-xs" aria-hidden="true">
          <i className="fa-solid fa-check"></i>
        </span>
      )}

      <span
        lang={language.locale}
        dir="auto"
        className={`font-display font-bold leading-none ${isLarge ? 'text-4xl' : 'text-2xl'} ${
          selected ? 'text-paper' : 'text-brand-600'
        }`}
      >
        {language.greeting}
      </span>

      <span className={`mt-auto pt-3 font-bold ${isLarge ? 'text-lg' : 'text-sm'}`}>{language.name}</span>
      {showsNativeName && (
        <span lang={language.locale} className={`text-xs ${selected ? 'text-paper/80' : 'text-slate-600'}`}>
          {language.nativeName}
        </span>
      )}

      {isLarge && (
        <span className="mt-3 flex items-center gap-2 text-sm font-bold text-brand-600 group-hover:text-brand-700">
          Practise conversation
          <i className="fa-solid fa-arrow-right transition-transform group-hover:translate-x-1" aria-hidden="true"></i>
        </span>
      )}
    </button>
  );
};

export default LanguageCard;
