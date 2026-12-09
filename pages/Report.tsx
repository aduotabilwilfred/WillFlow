import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowRight, ArrowUpRight, ArrowDownRight, AudioLines, Check, Clock, Flame, Gauge, House, Loader2, MessageSquare, Play, RotateCw,
  Sparkles, Target, Trophy, X,
} from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { BackLink, Blob, Sparkle, Tabs, durationLabel } from '../ui/primitives';
import { Icon } from '../ui/Icon';
import { RecordingPlayer } from '../ui/RecordingPlayer';
import { scenarioTone, toneClass } from '../ui/tones';
import { currentStreak, levelProgress, useStore } from '../state/store';
import { navigate } from '../state/router';
import { Scenario, SessionHistoryItem } from '../types';
import { shortDate, capitalise } from '../ui/format';

const TAG_CLEAN_REGEX = /\[{1,2}(?:E|I|B|Emotion|Intent|Behavior):\s*[^\]]+\]{1,2}/gi;
const PRONUNCIATION_TIP_REGEX = /Tip:\s*['"“]?([^'"“”]+)['"”]?\s*-\s*([^[\n\r\]]+)/i;
const clean = (t: string) => t.replace(PRONUNCIATION_TIP_REGEX, '').replace(TAG_CLEAN_REGEX, '').trim();

type Tab = 'overview' | 'grammar' | 'tips' | 'transcript';

/** "3 fewer than last time", lower being better. */
const compareLower = (now: number, before?: number) => {
  if (before === undefined) return 'Your first time on this scenario';
  const d = before - now;
  if (d === 0) return 'Same as last time';
  return d > 0 ? `${d} fewer than last time` : `${-d} more than last time`;
};

const Delta: React.FC<{ now?: number; before?: number }> = ({ now, before }) => {
  if (now === undefined || before === undefined || !before) return null;
  const d = Math.round(now - before);
  if (d === 0) return <span className="badge">Same as last time</span>;
  return (
    <span className={`badge bold ${d > 0 ? 'f-ok' : 'f-bad'}`}>
      {d > 0 ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />} {d > 0 ? 'Up' : 'Down'} {Math.abs(d)} from last time
    </span>
  );
};

const StatCard: React.FC<{ icon: React.ElementType; label: string; value: React.ReactNode; note: React.ReactNode; small?: boolean }> = ({ icon: I, label, value, note, small }) => (
  <div className="stat">
    <span className="flex items-center gap-2 t-label">
      <I size={18} aria-hidden="true" /> {label}
    </span>
    <span className={small ? 't-hlg' : 't-dlg'} style={small ? undefined : { fontWeight: 800 }}>
      {value}
    </span>
    <span className="t-cap muted">{note}</span>
  </div>
);

const Pending: React.FC<{ status?: string; onRetry: () => void; what: string }> = ({ status, onRetry, what }) =>
  status === 'failed' ? (
    <div className="banner f-bad">
      <AlertTriangle size={20} className="flex-none" aria-hidden="true" />
      <span className="flex-1">
        <b>Your coach could not finish the {what}.</b> Check your connection and try again.
      </span>
      <button type="button" className="btn btn-s btn-sm" onClick={onRetry}>
        <RotateCw size={16} aria-hidden="true" /> Retry
      </button>
    </div>
  ) : (
    <div className="card flex flex-col gap-3" role="status">
      <p className="flex items-center gap-2 t-label">
        <Loader2 size={18} className="spin" aria-hidden="true" /> Your coach is reviewing your {what}…
      </p>
      <span className="skel w-3/4" />
      <span className="skel w-1/2" />
      <span className="skel w-2/3" />
    </div>
  );

const NextSteps: React.FC<{ suggestions: Scenario[] }> = ({ suggestions }) => (
  <section className="flex flex-col gap-3" aria-labelledby="next-title">
    <h2 id="next-title" className="t-hmd">
      Next steps
    </h2>
    {suggestions.map((s) => (
      <a key={s.id} href={`#/practise/${encodeURIComponent(s.id)}/setup`} className="list-row hover-lift">
        <span className={`tile ${toneClass(scenarioTone(s))}`}>
          <Icon name={s.icon} size={22} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="t-label block">{s.title}</span>
          <span className="t-cap muted block line-clamp-1">{s.description}</span>
        </span>
        <ArrowRight size={20} aria-hidden="true" />
      </a>
    ))}
  </section>
);

export const ReportView: React.FC<{ itemId: string; fresh?: boolean }> = ({ itemId, fresh }) => {
  const { user, stats, lastResult, findScenario, scenarios, retryAnalysis, resumeSession, startSession, quickStart } = useStore();
  const [tab, setTab] = useState<Tab>('overview');
  const item = user?.history.find((h) => h.id === itemId);

  const previous = useMemo(() => {
    if (!user || !item) return undefined;
    return user.history.find((h) => h.id !== item.id && h.scenarioId === item.scenarioId && h.status !== 'saved' && new Date(h.date) < new Date(item.date));
  }, [user, item]);

  const suggestions = useMemo(() => {
    if (fresh && lastResult?.suggestions?.length) return lastResult.suggestions;
    return scenarios.filter((s) => item && s.id !== item.scenarioId && !s.isCustom).slice(0, 2);
  }, [fresh, lastResult, scenarios, item]);

  if (!user || !item) {
    return (
      <AppShell section="progress">
        <Page>
          <BackLink href="#/progress/history" label="History" />
          <h1 className="t-dlg mt-4">Report not found</h1>
          <p className="t-b muted mt-2">This session may have been removed.</p>
        </Page>
      </AppShell>
    );
  }

  const r = item.report;
  const scenario = findScenario(item.scenarioId);
  const tone = scenarioTone(scenario || { color: item.scenarioColor || 'sky', category: item.scenarioCategory, isCustom: item.isCustomScenario });
  const lp = levelProgress(stats);
  const streak = currentStreak(stats);
  const xp = fresh ? lastResult?.xp || 0 : 0;
  const audio = fresh ? lastResult?.audio : undefined;
  const pending = r.analysisStatus === 'pending';
  const failed = r.analysisStatus === 'failed';
  const hasScore = typeof r.fluencyScore === 'number' && r.fluencyScore > 0;
  const grammar = r.grammarCorrections || [];
  const tips = r.pronunciationTips || [];
  const insights = r.confidenceTips || [];
  const saved = item.status === 'saved';

  const practiseAgain = () => {
    if (scenario) startSession(scenario, item.settings);
    else quickStart();
  };

  const scoreCircle = (
    <div className="flex h-[104px] w-[104px] flex-none flex-col items-center justify-center rounded-full border-[2.5px] border-outline f-sun">
      {pending ? <Loader2 size={28} className="spin" aria-label="Scoring" /> : <span className="t-dlg" style={{ fontWeight: 800 }}>{hasScore ? Math.round(r.fluencyScore!) : '–'}</span>}
      <span className="t-cap">out of 100</span>
    </div>
  );

  const grammarTab = (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="t-hlg">Grammar</h2>
        {!pending && !failed && (
          <p className="t-bs muted">
            {grammar.length === 0 ? 'Nothing to fix this time.' : `${grammar.length === 1 ? 'One thing' : grammar.length === 2 ? 'Two things' : `${grammar.length} things`} to polish. Everything else sounded natural.`}
          </p>
        )}
      </div>
      {pending || failed ? (
        <Pending status={r.analysisStatus} onRetry={() => retryAnalysis(item.id)} what="grammar" />
      ) : (
        <>
          {grammar.map((g, i) => (
            <div key={i} className="card flex flex-col gap-2">
              <p className="flex items-start gap-2 t-b txt-bad">
                <X size={18} className="mt-0.5 flex-none" aria-hidden="true" />
                <s>{g.original}</s>
              </p>
              <p className="flex items-start gap-2 t-b txt-ok font-bold">
                <Check size={18} className="mt-0.5 flex-none" aria-hidden="true" />
                {g.correction}
              </p>
              <p className="rounded-2xl well px-3 py-2 t-bs">
                <b>Rule.</b> <span className="muted">{g.explanation}</span>
              </p>
            </div>
          ))}
          <div className="card f-ok flex items-center gap-3">
            <span className="tile tile-sm f-mint">
              <Check size={20} strokeWidth={2.6} aria-hidden="true" />
            </span>
            <span>
              <span className="t-label block">{grammar.length ? 'Nothing else to fix' : 'Perfect grammar!'}</span>
              <span className="t-bs muted block">{grammar.length ? 'The rest of your answers were clear and correct.' : 'Your coach did not spot any mistakes.'}</span>
            </span>
          </div>
        </>
      )}
    </div>
  );

  const insightsList = (
    <section className="flex flex-col gap-3" aria-labelledby="insights-title">
      <h2 id="insights-title" className="t-hmd">
        Coaching insights
      </h2>
      {pending || failed ? (
        <Pending status={r.analysisStatus} onRetry={() => retryAnalysis(item.id)} what="session" />
      ) : insights.length === 0 ? (
        <p className="t-bs muted">No extra tips this time. Keep going!</p>
      ) : (
        insights.map((t, i) => (
          <div key={i} className="card flex items-start gap-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border-[2.5px] border-outline f-sun t-label">{i + 1}</span>
            <p className="t-b">{t}</p>
          </div>
        ))
      )}
    </section>
  );

  const tipsTab = (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="t-hlg">Pronunciation</h2>
        <p className="t-bs muted">{tips.length ? 'Words your coach helped you with during the session.' : 'No pronunciation fixes this time.'}</p>
      </div>
      {tips.map((t, i) => (
        <div key={i} className="list-row">
          <span className="tile tile-sm f-sky">
            <AudioLines size={18} aria-hidden="true" />
          </span>
          <span className="t-label">{t.word}</span>
          <span className="t-bs muted flex-1">{t.correction}</span>
        </div>
      ))}
      {insightsList}
    </div>
  );

  const transcriptTab = (
    <div className="flex flex-col gap-3">
      <h2 className="t-hlg">Transcript</h2>
      {r.transcript.filter((t) => clean(t.text)).length === 0 && <p className="t-bs muted">Nothing was said in this session.</p>}
      <div className="flex flex-col gap-3">
        {r.transcript.map((t) => {
          const text = clean(t.text);
          return text ? (
            <div key={t.id} className={`bub ${t.role === 'user' ? 'me' : 'ai'}`}>
              {text}
            </div>
          ) : null;
        })}
      </div>
    </div>
  );

  const fillers = r.fillerWordCount;
  const pauses = r.awkwardPauseCount;

  const overviewTab = (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <StatCard icon={MessageSquare} label="Fillers" value={fillers} note={compareLower(fillers, previous?.report.fillerWordCount)} />
        <StatCard icon={Clock} label="Long pauses" value={pauses} note={compareLower(pauses, previous?.report.awkwardPauseCount)} />
        <StatCard icon={AudioLines} label="Pace" value={r.paceWPM ?? '–'} note="words per minute" />
        <StatCard icon={Sparkles} label="Tone" value={r.dominantEmotion || 'Neutral'} note={r.dominantIntent && r.dominantIntent !== 'Neutral' ? `Intent: ${r.dominantIntent}` : 'How you sounded'} small />
      </div>
      {insightsList}
    </div>
  );

  return (
    <AppShell section={fresh ? 'practise' : 'progress'} hideMobileNav={fresh}>
      <Page wide className={fresh ? 'pb-32 lg:pb-10' : ''}>
        {!fresh && (
          <div className="mb-4">
            <BackLink href="#/progress/history" label="History" />
          </div>
        )}

        {/* Hero */}
        <section className="relative -mx-4 -mt-5 overflow-hidden rounded-b-[32px] border-b-[2.5px] border-outline f-sun px-4 pb-5 pt-5 lg:mx-0 lg:mt-0 lg:rounded-[32px] lg:border-[2.5px] lg:p-10 reveal">
          <Blob size={200} color={fresh ? '#f7a1c0' : '#ffffff'} style={{ right: 80, top: -50 }} className="hidden lg:block" />
          <Blob size={130} color="#ffffff" style={{ left: -50, top: 160 }} className="lg:hidden" />
          <Sparkle size={34} color="#ffffff" style={{ right: '34%', top: 30 }} />
          <Sparkle size={26} color="#6ea8fe" style={{ right: 30, top: 150 }} delay=".6s" />
          <Sparkle size={26} color="#f4876a" style={{ right: '34%', top: 250 }} delay="1.1s" />

          <div className="relative flex items-center justify-between lg:hidden">
            <a href={fresh ? '#/home' : '#/progress/history'} className="btn btn-s btn-icon" aria-label="Close report">
              <X size={22} strokeWidth={2.4} aria-hidden="true" />
            </a>
            {fresh && (
              <span className="badge bold">
                <Flame size={14} aria-hidden="true" /> {streak} day streak
              </span>
            )}
          </div>

          <div className="relative mt-3 flex flex-col items-center text-center lg:mt-0 lg:items-start lg:text-left">
            <span className="mb-2 flex h-16 w-16 items-center justify-center rounded-full border-[2.5px] border-outline f-coral lg:hidden">
              {saved ? <Clock size={28} aria-hidden="true" /> : <Trophy size={28} aria-hidden="true" />}
            </span>
            <span className="badge bold hidden lg:inline-flex">
              <Icon name={scenario?.icon || item.scenarioIcon} size={14} /> {item.scenarioTitle} · {durationLabel(item.durationSeconds)}
            </span>
            <h1 className="t-hlg lg:t-dxl lg:mt-3">{saved ? 'Saved for later' : fresh ? 'Session complete!' : 'Session report'}</h1>
            <p className="t-bs muted lg:hidden">
              {item.scenarioTitle} · {durationLabel(item.durationSeconds)}
            </p>
            <p className="t-bl muted mt-2 hidden lg:block">
              {fresh ? (xp > 0 ? `You earned XP${streak > 1 ? ', kept your streak' : ''} and practised out loud.` : 'Nice work.') : `${shortDate(item.date)} · ${capitalise(item.settings.difficulty)} · ${item.settings.language} · voice ${item.settings.voiceName}`}
            </p>
            {fresh && xp > 0 && (
              <p className="mt-2 flex items-baseline gap-2 lg:absolute lg:right-0 lg:top-4 lg:mt-0 lg:flex-col lg:items-center lg:gap-0">
                <span style={{ fontWeight: 800, fontSize: 'clamp(64px, 9vw, 96px)', lineHeight: 1, letterSpacing: -2 }}>+{xp}</span>
                <span className="t-hmd">
                  XP<span className="hidden lg:inline"> earned</span>
                </span>
              </p>
            )}
            <div className="mt-4 hidden gap-3 lg:flex">
              {saved ? (
                <button type="button" className="btn btn-p btn-lg" onClick={() => resumeSession(item)}>
                  <Play size={20} fill="currentColor" aria-hidden="true" /> Resume session
                </button>
              ) : (
                <a href="#/home" className="btn btn-p btn-lg">
                  <House size={20} aria-hidden="true" /> Back to home
                </a>
              )}
              <button type="button" className="btn btn-i btn-lg" onClick={practiseAgain}>
                <RotateCw size={20} aria-hidden="true" /> Practise again
              </button>
            </div>
          </div>

          {fresh && (
            <div className="relative mt-5 lg:mt-10">
              <div className="mb-1.5 flex items-center justify-between t-label">
                <span>Level {stats.level}</span>
                <span>{lastResult?.leveledUp ? `Level up! Welcome to level ${stats.level}` : `${xp} XP closer to level ${stats.level + 1}`}</span>
              </div>
              <div className="bar" role="progressbar" aria-label="Level progress" aria-valuenow={Math.round(lp.pct)} aria-valuemin={0} aria-valuemax={100}>
                <i style={{ width: `${Math.max(4, lp.pct)}%` }} />
              </div>
              {streak > 0 && (
                <span className="badge bold mt-4 hidden lg:inline-flex">
                  <Flame size={14} aria-hidden="true" /> {streak} day streak {streak > 1 ? 'continues' : 'started'}
                </span>
              )}
            </div>
          )}
        </section>

        {/* Score card (mobile) */}
        <div className="card mt-5 flex items-center gap-4 lg:hidden">
          {scoreCircle}
          <div className="flex flex-col gap-1.5">
            <p className="t-hsm">Fluency score</p>
            <Delta now={r.fluencyScore} before={previous?.report.fluencyScore} />
            <p className="t-bs muted">
              {pending ? 'Scoring your session…' : failed ? 'Scoring failed. Retry below.' : previous ? `${compareLower(fillers, previous.report.fillerWordCount).replace('than last time', 'fillers than last time').replace('Same as last time', 'Same number of fillers as last time')}.` : 'Your first score on this scenario.'}
            </p>
          </div>
        </div>

        {/* Stat cards (desktop) */}
        <div className="mt-5 hidden grid-cols-4 gap-4 lg:grid">
          <StatCard
            icon={Target}
            label="Fluency score"
            value={pending ? <Loader2 size={32} className="spin" aria-label="Scoring" /> : hasScore ? Math.round(r.fluencyScore!) : '–'}
            note={pending ? 'Scoring…' : previous?.report.fluencyScore && hasScore ? (r.fluencyScore! - previous.report.fluencyScore >= 0 ? `Up ${Math.round(r.fluencyScore! - previous.report.fluencyScore)} from last time` : `Down ${Math.round(previous.report.fluencyScore - r.fluencyScore!)} from last time`) : 'Out of 100'}
          />
          <StatCard icon={MessageSquare} label="Fillers" value={fillers} note={compareLower(fillers, previous?.report.fillerWordCount)} />
          <StatCard icon={Clock} label="Long pauses" value={pauses} note={compareLower(pauses, previous?.report.awkwardPauseCount)} />
          <StatCard icon={Sparkles} label="Tone" value={r.dominantEmotion || 'Neutral'} note={`Pace ${r.paceWPM ?? '–'} wpm`} small />
        </div>

        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
          <div className="flex flex-col gap-5">
            <Tabs
              value={tab}
              onChange={setTab}
              label="Report sections"
              className="lg:max-w-[520px]"
              options={[
                { id: 'overview', label: 'Overview' },
                { id: 'grammar', label: 'Grammar' },
                { id: 'tips', label: 'Tips' },
                { id: 'transcript', label: 'Transcript' },
              ]}
            />
            <div role="tabpanel" className="fade-in" key={tab}>
              {tab === 'overview' ? overviewTab : tab === 'grammar' ? grammarTab : tab === 'tips' ? tipsTab : transcriptTab}
            </div>
            {typeof r.vocabularyScore === 'number' && r.vocabularyScore > 0 && tab === 'overview' && (
              <div className="card flex items-center gap-3">
                <Gauge size={22} aria-hidden="true" />
                <span className="t-label flex-1">Vocabulary score</span>
                <span className="t-hmd">{Math.round(r.vocabularyScore)}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-6 lg:mt-0 lg:sticky lg:top-8">
            {audio ? (
              <RecordingPlayer blob={audio} transcript={r.transcript} cleanText={clean} />
            ) : (
              <div className="card f-sunken">
                <p className="t-label">Recording</p>
                <p className="t-bs muted mt-1">
                  {fresh ? 'Recordings are off. Turn on “Save recordings” in Profile to keep the audio.' : 'Audio is available on the results screen right after a session. Download it there to keep it.'}
                </p>
              </div>
            )}
            {saved && (
              <button type="button" className="btn btn-p btn-blk lg:hidden" onClick={() => resumeSession(item)}>
                <Play size={20} fill="currentColor" aria-hidden="true" /> Resume session
              </button>
            )}
            <NextSteps suggestions={suggestions} />
          </div>
        </div>
      </Page>

      {fresh && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-outline bg-canvas px-4 pb-4 pt-3 lg:hidden">
          <button type="button" className="btn btn-p btn-lg btn-blk" onClick={() => navigate('/home')}>
            <House size={20} aria-hidden="true" /> Back to home
          </button>
        </div>
      )}
    </AppShell>
  );
};

/** The results screen right after a session. */
const Results: React.FC = () => {
  const { lastResult } = useStore();
  useEffect(() => {
    if (!lastResult) navigate('/home', { replace: true });
  }, [lastResult]);
  if (!lastResult) return null;
  return <ReportView itemId={lastResult.historyId} fresh />;
};

export default Results;
