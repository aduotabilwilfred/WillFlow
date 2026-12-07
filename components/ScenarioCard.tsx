import React from 'react';
import { Scenario } from '../types';
import { scenarioTileClass, scenarioLabel } from './tileStyles';

interface ScenarioCardProps {
  scenario: Scenario;
  onClick: (scenario: Scenario) => void;
  onDelete?: (id: string) => void;
}

const ScenarioCard: React.FC<ScenarioCardProps> = ({ scenario, onClick, onDelete }) => {
  const canDelete = scenario.isCustom && onDelete;

  return (
    <div className="group relative flex flex-col bg-paper-light rounded-2xl border border-paper-line hover:border-brand-300 hover:shadow-md transition-all duration-200 w-full text-left">
      <button
        type="button"
        onClick={() => onClick(scenario)}
        className="flex-1 flex flex-col items-start p-5 sm:p-6 text-left rounded-2xl"
      >
        <div className={`flex items-start justify-between w-full gap-3 mb-4 ${canDelete ? 'pr-10' : ''}`}>
          <div className={`flex items-center justify-center w-12 h-12 rounded-xl shrink-0 ${scenarioTileClass(scenario)}`} aria-hidden="true">
            <i className={`fa-solid ${scenario.icon} text-lg`}></i>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-paper rounded-full px-2.5 py-1 whitespace-nowrap">
            {scenarioLabel(scenario)}
          </span>
        </div>

        <h3 className="text-lg font-bold text-ink mb-1">{scenario.title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{scenario.description}</p>

        <span className="mt-auto pt-4 flex items-center gap-2 text-sm font-bold text-brand-600 group-hover:text-brand-700">
          Start session
          <i className="fa-solid fa-arrow-right transition-transform group-hover:translate-x-1" aria-hidden="true"></i>
        </span>
      </button>

      {canDelete && (
        <button
          type="button"
          onClick={() => onDelete!(scenario.id)}
          className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Delete custom scenario"
          aria-label={`Delete custom scenario ${scenario.title}`}
        >
          <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
        </button>
      )}
    </div>
  );
};

export default ScenarioCard;
