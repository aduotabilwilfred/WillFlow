import React, { useMemo, useState } from 'react';
import { Info, Search, X } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { CreateScenarioCard, ScenarioCard } from '../ui/ScenarioCard';
import { Modal } from '../ui/primitives';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { Scenario } from '../types';
import { capitalise } from '../ui/format';

type Filter = 'all' | 'Professional' | 'Learning' | 'Social' | 'Fluency' | 'custom';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Professional', label: 'Professional' },
  { id: 'Learning', label: 'Language' },
  { id: 'Social', label: 'Social' },
  { id: 'Fluency', label: 'Fluency drill' },
  { id: 'custom', label: 'Custom' },
];

const Library: React.FC = () => {
  const { scenarios, prefs, deleteScenario } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState<Scenario | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (filter === 'custom' && !s.isCustom) return false;
      if (filter !== 'all' && filter !== 'custom' && (s.isCustom || s.category !== filter)) return false;
      if (q && !`${s.title} ${s.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [scenarios, filter, query]);

  const last = prefs.lastSettings;

  return (
    <AppShell section="practise">
      <Page wide>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="t-dlg">Practise</h1>
            <p className="t-b muted mt-1">Pick a scenario. We remember your last settings.</p>
          </div>
          <div className="input lg:w-[300px]" role="search">
            <Search size={20} strokeWidth={2.2} aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search scenarios" aria-label="Search scenarios" />
            {query && (
              <button type="button" className="input-icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filter scenarios">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={`chip flex-none ${filter === f.id ? 'on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>

        {last && (
          <div className="banner f-sunsoft mt-4">
            <Info size={20} className="flex-none" aria-hidden="true" />
            <span>
              Using your last settings: <b>{capitalise(last.difficulty)}</b>
              {last.language && last.language !== 'English' ? (
                <>
                  {' '}
                  · <b>{last.language}</b>
                </>
              ) : null}{' '}
              · voice <b>{last.voiceName}</b>. Change them on the next screen.
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-live="polite">
          {list.map((s, i) => (
            <ScenarioCard
              key={s.id}
              scenario={s}
              className="reveal"
              style={{ ['--d' as any]: `${Math.min(i, 8) * 50}ms` }}
              onEdit={s.isCustom ? () => navigate(`/practise/${encodeURIComponent(s.id)}/edit`) : undefined}
              onDelete={s.isCustom ? () => setToDelete(s) : undefined}
            />
          ))}
          {(filter === 'all' || filter === 'custom') && !query && <CreateScenarioCard />}
        </div>
        {list.length === 0 && (
          <div className="card f-sunken mt-4 text-center">
            <p className="t-hsm">No scenarios match “{query}”.</p>
            <p className="t-bs muted mt-1">Try another word, or create your own scenario.</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" className="btn btn-s btn-sm" onClick={() => { setQuery(''); setFilter('all'); }}>
                Clear search
              </button>
              <a href="#/practise/new" className="btn btn-a btn-sm">
                Create one
              </a>
            </div>
          </div>
        )}

        <Modal open={!!toDelete} onClose={() => setToDelete(null)} labelledBy="del-title">
          <h2 id="del-title" className="t-hmd">
            Delete “{toDelete?.title}”?
          </h2>
          <p className="t-b muted mt-2">Your past sessions stay in your history. You cannot undo this.</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              className="btn btn-p btn-blk"
              style={{ background: 'var(--danger)', color: '#fff' }}
              onClick={() => {
                if (toDelete) deleteScenario(toDelete.id);
                setToDelete(null);
              }}
            >
              Delete scenario
            </button>
            <button type="button" className="btn btn-s btn-blk" onClick={() => setToDelete(null)}>
              Keep it
            </button>
          </div>
        </Modal>
      </Page>
    </AppShell>
  );
};

export default Library;
