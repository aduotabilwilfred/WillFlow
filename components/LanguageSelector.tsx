import React from 'react';
import { LANGUAGES } from '../constants';
import { LanguageConfig } from '../types';
import LanguageCard from './LanguageCard';

interface LanguageSelectorProps {
  onSelect: (language: LanguageConfig) => void;
  onCancel: () => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ onSelect, onCancel }) => {
  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <button
          type="button"
          onClick={onCancel}
          className="mb-2 text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1 transition-colors"
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          Back to Dashboard
        </button>
        <h2 className="text-2xl font-bold text-ink">Choose a language</h2>
        <p className="text-slate-600">Pick the language you want to practise today.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {LANGUAGES.map((lang) => (
          <LanguageCard key={lang.id} language={lang} onClick={onSelect} size="large" />
        ))}
      </div>
    </div>
  );
};

export default LanguageSelector;
