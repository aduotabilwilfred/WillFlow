import React from 'react';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Scenario } from '../types';
import { Icon } from './Icon';
import { scenarioLabel, scenarioTone, toneClass } from './tones';

export const ScenarioCard: React.FC<{
  scenario: Scenario;
  onEdit?: () => void;
  onDelete?: () => void;
  className?: string;
  style?: React.CSSProperties;
}> = ({ scenario, onEdit, onDelete, className, style }) => {
  const tone = scenarioTone(scenario);
  const custom = scenario.isCustom && (onEdit || onDelete);
  return (
    <div className={`relative h-full ${className || ''}`} style={style}>
      <a href={`#/practise/${encodeURIComponent(scenario.id)}/setup`} className={`scn ${toneClass(tone)} h-full`} style={{ minHeight: 206 }}>
        <span className="flex items-start justify-between gap-2">
          <span className="tile">
            <Icon name={scenario.icon} size={24} />
          </span>
          {!custom && <span className="badge">{scenarioLabel(scenario)}</span>}
        </span>
        <span className="t-hmd block">{scenario.title}</span>
        <span className="t-bs block muted line-clamp-3">{scenario.description}</span>
        <span className="go">
          Start session <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
        </span>
      </a>
      {custom && (
        <span className="absolute right-4 top-4 flex gap-2">
          {onEdit && (
            <button type="button" className="btn btn-s btn-icon" style={{ width: 44, height: 44, minHeight: 44, background: '#fff', color: '#1a1a2e' }} onClick={onEdit} aria-label={`Edit ${scenario.title}`}>
              <Pencil size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button type="button" className="btn btn-s btn-icon" style={{ width: 44, height: 44, minHeight: 44, background: '#fff', color: '#1a1a2e' }} onClick={onDelete} aria-label={`Delete ${scenario.title}`}>
              <Trash2 size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </span>
      )}
    </div>
  );
};

export const CreateScenarioCard: React.FC = () => (
  <a
    href="#/practise/new"
    className="flex h-full flex-col items-center justify-center gap-2 rounded-[24px] border-[2.5px] border-dashed border-outline p-6 text-center hover-lift"
    style={{ minHeight: 206 }}
  >
    <span className="tile f-sun mb-2">
      <Plus size={26} strokeWidth={2.6} aria-hidden="true" />
    </span>
    <span className="t-hmd">Create a custom scenario</span>
    <span className="t-bs muted">Describe a role and your coach plays it.</span>
  </a>
);
