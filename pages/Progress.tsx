import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Captions, Clock, Download, Flame, Lightbulb, MessageSquare, Play, Sparkles } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { Tabs, durationLabel, useMedia } from '../ui/primitives';
import { CoachArt } from '../ui/Coach';
import { Icon } from '../ui/Icon';
import { LineChart } from '../ui/LineChart';
import { scenarioTone, toneClass } from '../ui/tones';
import { currentStreak, useStore } from '../state/store';
import { navigate } from '../state/router';
import { SessionHistoryItem } from '../types';
import { capitalise, confidenceScore, shortDate } from '../ui/format';
import { WeeklyChart } from './Home';

type Range = 'last10' | '30d' | 'all';

const fpm = (h: SessionHistoryItem) => h.report.fillerWordsPerMinute ?? h.report.fillerWordCount / Math.max(h.durationSeconds / 60, 0.1);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Minutes practised per day for the last 35 days, oldest first. */
const calendar = (history: SessionHistoryItem[]) => {
  const today = new Date();
  return Array.from({ length: 35 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (34 - i));
    const key = d.toDateString();
    const mins = history.filter((h) => new Date(h.date).toDateString() === key).reduce((a, h) => a + h.durationSeconds / 60, 0);
    return { date: d, mins };
  });
};

const bestRun = (history: SessionHistoryItem[]) => {
  const days = Array.from(new Set(history.map((h) => new Date(new Date(h.date).toDateString()).getTime()))).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const d of days) {
    run = prev && Math.round((d - prev) / 86_400_000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
};

const HistoryCard: React.FC<{ item: SessionHistoryItem }> = ({ item }) => {
  const { findScenario, resumeSession } = useStore();
  const scenario = findScenario(item.scenarioId);
  const tone = scenarioTone(scenario || { color: item.scenarioColor || 'sky', category: item.scenarioCategory, isCustom: item.isCustomScenario });
  const lang = item.settings.language && item.settings.language !== 'English' && item.scenarioId.startsWith('language') ? ` · ${item.settings.language.replace(' (Mandarin)', '')}` : '';
  const canResume = !!scenario || item.scenarioId.startsWith('language_');
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className={`tile tile-sm ${toneClass(tone)}`}>
          <Icon name={scenario?.icon || item.scenarioIcon} size={20} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="t-label">
            {item.scenarioTitle}
            {lang}
          </p>
          <p className="t-cap muted">
            {shortDate(item.date)} · {capitalise(item.settings.difficulty)}
          </p>
        </div>
        {item.status === 'saved' && (
          <span className="badge bold f-sunsoft">
            <Download size={12} aria-hidden="true" /> Saved
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="badge">
          <Clock size={12} aria-hidden="true" /> {durationLabel(item.durationSeconds)}
        </span>
        <span className="badge">
          <MessageSquare size={12} aria-hidden="true" /> {item.report.fillerWordCount} filler{item.report.fillerWordCount === 1 ? '' : 's'}
        </span>
        <span className="badge">{capitalise(item.settings.difficulty)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`#/progress/report/${item.id}`} className="btn btn-s">
          <Captions size={20} aria-hidden="true" /> {item.status === 'saved' ? 'Transcript' : 'Report'}
        </a>
        {canResume && (
          <button type="button" className="btn btn-i" onClick={() => resumeSession(item)}>
            <Play size={18} fill="currentColor" aria-hidden="true" /> Resume
          </button>
        )}
      </div>
    </div>
  );
};

const HistoryList: React.FC = () => {
  const { user } = useStore();
  const history = user?.history || [];
  const top = useMemo(() => {
    const counts = new Map<string, number>();
    history.filter((h) => !h.scenarioId.startsWith('language')).forEach((h) => counts.set(h.scenarioTitle, (counts.get(h.scenarioTitle) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
  }, [history]);
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(12);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const list = history.filter((h) =>
    filter === 'all' ? true : filter === 'language' ? h.scenarioId.startsWith('language') : filter === 'week' ? new Date(h.date).getTime() > weekAgo : h.scenarioTitle === filter,
  );
  const filters = [
    { id: 'all', label: 'All' },
    ...top.map((t) => ({ id: t, label: t })),
    ...(history.some((h) => h.scenarioId.startsWith('language')) ? [{ id: 'language', label: 'Language' }] : []),
    { id: 'week', label: 'This week' },
  ];

  if (history.length === 0) {
    return (
      <div className="card f-sunken text-center">
        <p className="t-hsm">No sessions yet</p>
        <p className="t-bs muted mt-1">Your finished and saved sessions will appear here.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:px-0" role="group" aria-label="Filter history">
        {filters.map((f) => (
          <button key={f.id} type="button" className={`chip flex-none ${filter === f.id ? 'on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {list.slice(0, shown).map((h) => (
          <HistoryCard key={h.id} item={h} />
        ))}
      </div>
      {list.length === 0 && <p className="t-bs muted">No sessions match this filter.</p>}
      {list.length > shown && (
        <button type="button" className="btn btn-s self-center" onClick={() => setShown((s) => s + 12)}>
          Show more
        </button>
      )}
    </div>
  );
};

const Progress: React.FC<{ view: 'overview' | 'history' }> = ({ view }) => {
  const { user, stats, avatar } = useStore();
  const desktop = useMedia('(min-width: 1024px)');
  const [range, setRange] = useState<Range>('last10');
  const history = user?.history || [];
  const done = history.filter((h) => h.status !== 'saved');

  useEffect(() => {
    if (desktop && view === 'history') document.getElementById('history')?.scrollIntoView({ block: 'start' });
  }, [desktop, view]);

  const inRange = useMemo(() => {
    const chronological = [...done].sort((a, b) => +new Date(a.date) - +new Date(b.date));
    if (range === 'last10') return chronological.slice(-10);
    if (range === '30d') return chronological.filter((h) => +new Date(h.date) > Date.now() - 30 * 86_400_000);
    return chronological;
  }, [done, range]);

  const totalHrs = done.reduce((a, h) => a + h.durationSeconds, 0) / 3600;
  const fillerSeries = inRange.map(fpm);
  const confSeries = inRange.map(confidenceScore);
  const vocabSeries = inRange.filter((h) => (h.report.vocabularyScore || 0) > 0).map((h) => h.report.vocabularyScore!);
  const half = Math.floor(fillerSeries.length / 2);
  const fillersEarly = avg(fillerSeries.slice(0, half));
  const fillersLate = avg(fillerSeries.slice(half));
  const fillerTrend = fillerSeries.length < 4 ? 'Not enough sessions yet' : fillersLate < fillersEarly - 0.2 ? 'Improving' : fillersLate > fillersEarly + 0.2 ? 'Rising, keep at it' : 'Steady';
  const confident = inRange.filter((h) => h.report.dominantEmotion === 'Confident' || h.report.dominantEmotion === 'Excited').length;
  const vocabGrowth = vocabSeries.length >= 2 ? Math.round(vocabSeries[vocabSeries.length - 1] - vocabSeries[0]) : 0;
  const labels = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));
  const streak = currentStreak(stats);
  const cal = calendar(history);
  const best = bestRun(history);

  const insights: string[] = [];
  if (fillerSeries.length >= 4) {
    if (fillersLate < fillersEarly - 0.2) insights.push(`Your fillers fell from ${round1(fillersEarly)} to ${round1(fillersLate)} a minute across these sessions. That is a real change.`);
    else if (fillersLate > fillersEarly + 0.2) insights.push(`Your fillers rose from ${round1(fillersEarly)} to ${round1(fillersLate)} a minute. Try pausing silently instead of saying “um”.`);
    else insights.push(`Your fillers are steady at about ${round1(fillersLate)} a minute. A short Fluency booster drill can push that down.`);
  }
  const nervous = inRange.filter((h) => h.report.dominantEmotion === 'Nervous' || h.report.dominantEmotion === 'Hesitant').length;
  if (nervous > 0) insights.push(`You sounded nervous or hesitant in ${nervous} of ${inRange.length} sessions. Try the breathing warm-up in Social confidence before an interview.`);
  if (confident > 0) insights.push(`You sounded confident in ${confident} of ${inRange.length} sessions. Keep that energy going.`);
  if (insights.length === 0) insights.push('Complete a few more sessions and your coach will spot patterns in your speaking here.');

  const empty = done.length === 0;
  const sub = empty ? '0 sessions analysed.' : `${done.length} session${done.length === 1 ? '' : 's'} analysed.${fillerTrend === 'Improving' ? ' Your fillers are heading the right way.' : ''}`;

  const kpis = (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <div className="stat">
        <span className="flex items-center gap-2 t-label"><Clock size={18} aria-hidden="true" /> Total practice</span>
        <span className="t-dlg" style={{ fontWeight: 800 }}>{totalHrs >= 1 ? `${round1(totalHrs)} hrs` : `${Math.round(totalHrs * 60)} min`}</span>
        <span className="t-cap muted">{stats.sessionsCompleted} sessions</span>
      </div>
      <div className="stat">
        <span className="flex items-center gap-2 t-label"><MessageSquare size={18} aria-hidden="true" /> Fillers a minute</span>
        <span className="t-dlg" style={{ fontWeight: 800 }}>{fillerSeries.length ? round1(avg(fillerSeries.slice(-3))) : '–'}</span>
        <span className="t-cap muted">{fillerTrend}</span>
      </div>
      <div className="stat">
        <span className="flex items-center gap-2 t-label"><Sparkles size={18} aria-hidden="true" /> Confidence<span className="hidden lg:inline"> rate</span></span>
        <span className="t-dlg" style={{ fontWeight: 800 }}>{inRange.length ? `${Math.round((confident / inRange.length) * 100)}%` : '–'}</span>
        <span className="t-cap muted">Of sessions</span>
      </div>
      <div className="stat">
        <span className="flex items-center gap-2 t-label"><BookOpen size={18} aria-hidden="true" /> Vocab growth</span>
        <span className="t-dlg" style={{ fontWeight: 800 }}>{vocabSeries.length >= 2 ? `${vocabGrowth >= 0 ? '+' : ''}${vocabGrowth}` : '–'}</span>
        <span className="t-cap muted">{vocabSeries.length < 2 ? 'Needs two scored sessions' : vocabGrowth > 2 ? 'Growing' : vocabGrowth < -2 ? 'Dipping' : 'Steady'}</span>
      </div>
    </div>
  );

  const chartCard = (title: string, sub: string, chart: React.ReactNode, n: number) => (
    <div className="card flex flex-col gap-3">
      <div>
        <h2 className="t-hsm">{title}</h2>
        <p className="t-cap muted">{sub}</p>
      </div>
      {n >= 2 ? chart : (
        <>
          <p className="t-bs muted">Complete more sessions to see trends. Two sessions are enough to draw your first line.</p>
          <div className="skel h-24 rounded-2xl" />
        </>
      )}
    </div>
  );

  const charts = (
    <div className="grid gap-4 lg:grid-cols-3">
      {chartCard('Fluency trends', 'Fillers per minute. Lower is better.', <LineChart values={fillerSeries} labels={labels(fillerSeries.length)} color="var(--c1)" marker="circle" legend="Fillers per minute" />, fillerSeries.length)}
      {chartCard('Confidence arc', 'Confidence score from 0 to 100.', <LineChart values={confSeries} labels={labels(confSeries.length)} color="var(--c2)" dash="6 4" marker="square" max={100} ticks={[0, 25, 50, 75, 100]} legend="Confidence score" format={(v) => String(Math.round(v))} />, confSeries.length)}
      {chartCard('Vocabulary and complexity', 'Vocabulary score from 0 to 100.', <LineChart values={vocabSeries} labels={labels(vocabSeries.length)} color="var(--c3)" dash="2 4" marker="triangle" max={100} ticks={[0, 25, 50, 75, 100]} legend="Vocabulary score" format={(v) => String(Math.round(v))} />, vocabSeries.length)}
    </div>
  );

  const insightCard = (
    <div className="card f-sunsoft flex flex-col gap-3">
      <h2 className="flex items-center gap-2 t-hmd"><Lightbulb size={22} aria-hidden="true" /> Insights from your coach</h2>
      {insights.map((t, i) => <p key={i} className="t-b">{t}</p>)}
    </div>
  );

  const streakCard = (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="t-hmd">Streak calendar</h2>
        <span className="badge bold f-sun"><Flame size={14} aria-hidden="true" /> {streak} day streak</span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 lg:gap-2">
        {cal.map((c, i) => (
          <span
            key={i}
            className="aspect-[1.1] rounded-xl border-2 border-outline"
            style={{ background: c.mins === 0 ? 'var(--sunken)' : c.mins < 5 ? 'var(--accent-soft)' : c.mins < 10 ? 'var(--accent)' : 'var(--brand)' }}
            title={`${c.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}: ${Math.round(c.mins)} min`}
            aria-label={`${c.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${Math.round(c.mins)} minutes`}
            role="img"
          />
        ))}
      </div>
      <p className="t-cap muted">Darker squares are longer sessions. {best > 0 ? `Your best run is ${best} day${best === 1 ? '' : 's'}.` : 'Practise two days in a row to start a run.'}</p>
    </div>
  );

  const emptyState = (
    <div className="card card-lg well flex flex-col items-center gap-3 text-center">
      <CoachArt config={avatar} mood="idle" size={160} background="#b08cff" />
      <h2 className="t-hlg">No sessions yet</h2>
      <p className="t-b muted">Complete a session to see your trends, streak and history here.</p>
      <a href="#/practise" className="btn btn-p btn-lg btn-blk mt-1">
        <Play size={20} fill="currentColor" aria-hidden="true" /> Start practice
      </a>
    </div>
  );

  const rangeTabs = (
    <Tabs value={range} onChange={setRange} label="Time range" options={[{ id: 'last10', label: 'Last 10' }, { id: '30d', label: '30 days' }, { id: 'all', label: 'All time' }]} />
  );

  return (
    <AppShell section="progress">
      <Page wide>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="t-dlg">Progress</h1>
            <p className="t-b muted mt-1">{!desktop && view === 'history' ? 'Review and resume your conversations.' : sub}</p>
          </div>
          {!empty && <div className="hidden lg:block lg:w-[300px]">{rangeTabs}</div>}
        </div>

        <div className="mt-4 lg:hidden">
          <Tabs value={view} onChange={(v) => navigate(v === 'history' ? '/progress/history' : '/progress', { replace: true })} label="Progress view" options={[{ id: 'overview', label: 'Overview' }, { id: 'history', label: 'History' }]} />
        </div>

        {desktop ? (
          <div className="mt-6 flex flex-col gap-6">
            {empty ? emptyState : kpis}
            {charts}
            <section id="history" className="card card-lg flex flex-col gap-4 scroll-mt-6">
              <h2 className="t-hlg">Session history</h2>
              <HistoryList />
            </section>
            <div className="grid grid-cols-2 items-start gap-6">
              {insightCard}
              {streakCard}
            </div>
          </div>
        ) : view === 'history' ? (
          <div className="mt-5">
            <HistoryList />
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-5">
            {empty ? emptyState : (
              <>
                {rangeTabs}
                {kpis}
              </>
            )}
            {charts}
            {!empty && insightCard}
            {!empty && streakCard}
            {!empty && <WeeklyChart />}
          </div>
        )}
      </Page>
    </AppShell>
  );
};

export default Progress;
