import React from 'react';
import { ArrowRight, Bell, Briefcase, Check, Clock, Crown, Flame, Play, Sparkles, Star, Zap } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { CoachArt } from '../ui/Coach';
import { Blob, ProfilePhoto, Sparkle } from '../ui/primitives';
import { Icon } from '../ui/Icon';
import { ScenarioCard } from '../ui/ScenarioCard';
import { resourceTone, scenarioTone, toneClass } from '../ui/tones';
import { currentStreak, levelProgress, practisedToday, useStore } from '../state/store';
import { firstName, longDate, relativeTime, weekActivity, capitalise } from '../ui/format';
import { SCENARIOS } from '../constants';
import { Resource } from '../types';

const SectionHead: React.FC<{ title: string; right?: React.ReactNode; id?: string }> = ({ title, right, id }) => (
  <div className="flex items-center justify-between gap-3">
    <h2 className="t-hlg" id={id}>
      {title}
    </h2>
    {right}
  </div>
);

export const WeeklyChart: React.FC<{ compact?: boolean }> = () => {
  const { user, stats } = useStore();
  const days = weekActivity(user?.history || []);
  const max = Math.max(10, ...days.map((d) => d.minutes));
  const total = Math.round(days.reduce((a, d) => a + d.minutes, 0));
  const streak = currentStreak(stats);
  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="t-hmd">Weekly activity</h2>
        <a href="#/progress" className="t-label txt-link">
          View progress
        </a>
      </div>
      <div className="grid grid-cols-7 items-end gap-2" style={{ height: 160 }} role="img" aria-label={`Minutes practised this week: ${days.map((d) => `${d.name} ${Math.round(d.minutes)}`).join(', ')}`}>
        {days.map((d) => {
          const h = d.minutes > 0 ? Math.max(14, (d.minutes / max) * 118) : 0;
          return (
            <div key={d.name} className="flex h-full flex-col items-center justify-end gap-1">
              {d.minutes > 0 && <span className="t-cap muted">{Math.max(1, Math.round(d.minutes))}m</span>}
              <span
                className="block w-full rounded-[10px] border-[2.5px] border-outline"
                style={{ height: h || 6, background: h ? (d.isToday ? 'var(--brand)' : 'var(--sky)') : 'var(--surface)' }}
              />
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-7 gap-2 -mt-2">
        {days.map((d) => (
          <span key={d.name} className={`t-cap text-center ${d.isToday ? 'font-bold' : 'muted'}`}>
            {d.name}
          </span>
        ))}
      </div>
      <p className="t-bs muted">
        {total === 0 ? 'No practice yet this week. Ten minutes is a great start.' : `${total} minute${total === 1 ? '' : 's'} this week.${streak > 1 ? ` ${streak} days in a row.` : ''}`}
      </p>
    </div>
  );
};

export const FriendsThisWeek: React.FC = () => {
  const { user, stats, prefs } = useStore();
  if (!user) return null;
  const rows = [
    ...user.friends.map((f) => ({ id: f.id, name: f.name, level: f.level, xp: f.xp, me: false, online: f.isOnline, color: f.avatarConfig.backgroundColor })),
    { id: 'me', name: 'You', level: stats.level, xp: stats.xp, me: true, online: true, color: prefs.photoColor },
  ].sort((a, b) => b.xp - a.xp);
  const meIndex = rows.findIndex((r) => r.me);
  const shown = rows.length <= 3 ? rows : rows.slice(0, 3).some((r) => r.me) ? rows.slice(0, 3) : [...rows.slice(0, 2), rows[meIndex]];
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="t-hmd">Friends this week</h2>
        <a href="#/friends" className="t-label txt-link">
          See all
        </a>
      </div>
      {user.friends.length === 0 && <p className="t-bs muted">Add a practice partner to compare progress and keep each other going.</p>}
      {shown.map((r) => {
        const rank = rows.indexOf(r) + 1;
        return (
          <div key={r.id} className={`list-row ${r.me ? 'f-sunsoft' : ''}`}>
            <ProfilePhoto name={r.me ? user.name : r.name} color={r.color} size={40} online={r.online} />
            <span className="flex-1 min-w-0">
              <span className="t-label block truncate">{r.name}</span>
              <span className="t-cap muted block">
                Lvl {r.level} · {r.xp.toLocaleString()} XP
              </span>
            </span>
            {rank === 1 ? (
              <span className="badge bold f-sun">
                <Crown size={14} aria-hidden="true" /> 1st
              </span>
            ) : (
              <span className="badge bold">#{rank}</span>
            )}
          </div>
        );
      })}
      {user.friends.length === 0 && (
        <a href="#/friends" className="btn btn-s btn-sm btn-blk">
          Invite a friend
        </a>
      )}
    </div>
  );
};

export const ResourceRow: React.FC<{ resource: Resource; done?: boolean }> = ({ resource, done }) => (
  <a href={`#/resource/${encodeURIComponent(resource.id)}`} className="list-row hover-lift">
    <span className={`tile ${toneClass(resourceTone(resource.imageColor))}`}>
      <Icon name={resource.icon} size={22} />
    </span>
    <span className="flex-1 min-w-0">
      <span className="t-label block">{resource.title}</span>
      <span className="t-cap muted flex flex-wrap items-center gap-x-1">
        {resource.category} · {resource.duration}
        {resource.isGenerated && (
          <>
            {' '}
            · <Sparkles size={12} aria-hidden="true" /> AI generated
          </>
        )}
      </span>
    </span>
    {done ? (
      <span className="badge bold f-ok">
        <Check size={14} strokeWidth={2.6} aria-hidden="true" /> Done
      </span>
    ) : (
      <span className="badge bold f-sunsoft">+{resource.xp} XP</span>
    )}
  </a>
);

const Home: React.FC = () => {
  const { user, stats, avatar, prefs, resources, resourcesLoading, completedResources, quickStart, resumeSession, findScenario } = useStore();
  if (!user) return null;
  const lp = levelProgress(stats);
  const streak = currentStreak(stats);
  const saved = user.history.find((h) => h.status === 'saved');
  const savedScenario = saved ? findScenario(saved.scenarioId) : undefined;
  const name = firstName(user.name);
  const doneToday = practisedToday(stats);

  return (
    <AppShell section="home">
      <Page wide>
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a href="#/profile" className="lg:hidden" aria-label="Profile">
              <ProfilePhoto name={user.name} color={prefs.photoColor} size={44} />
            </a>
            <div className="min-w-0">
              <p className="t-bs muted">
                <span className="lg:hidden">{longDate().split(' ')[0]}</span>
                <span className="hidden lg:inline">{longDate()}</span>
              </p>
              <h1 className="t-hlg truncate">Hi, {name}</h1>
            </div>
          </div>
          <span className="badge bold f-sun lg:hidden" style={{ minHeight: 36, padding: '4px 14px', fontSize: 14 }}>
            <Flame size={16} aria-hidden="true" /> {streak} day streak
          </span>
          <div className="hidden lg:flex items-center gap-3">
            <a href="#/profile" className="btn btn-s btn-icon" aria-label={prefs.dailyReminder ? 'Daily reminder is on. Change it in Profile' : 'Daily reminder is off. Change it in Profile'}>
              <Bell size={20} strokeWidth={2.2} aria-hidden="true" />
            </a>
            <a href="#/profile" aria-label="Profile">
              <ProfilePhoto name={user.name} color={prefs.photoColor} size={48} />
            </a>
          </div>
        </header>

        {prefs.dailyReminder && !doneToday && new Date().getHours() >= 18 && (
          <div className="banner f-sunsoft mt-4" role="status">
            <Bell size={20} className="flex-none" aria-hidden="true" />
            <span className="flex-1">
              <b>Daily reminder.</b> {streak > 0 ? `A five-minute session keeps your ${streak} day streak alive.` : 'A five-minute session is a great way to end the day.'}
            </span>
            <button type="button" className="btn btn-a btn-sm" onClick={quickStart}>
              Quick start
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-6 lg:mt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
          {/* Left column on desktop; children reorder on phones. */}
          <div className="contents lg:flex lg:flex-col lg:gap-8">
            <section className="relative overflow-hidden rounded-[32px] border-[2.5px] border-outline f-sky p-5 lg:p-8 order-1 lg:order-none reveal" aria-labelledby="hero-title">
              <Blob size={300} color="#ffd84d" style={{ right: -120, top: 60 }} />
              <Blob size={170} color="#f7a1c0" style={{ right: 0, top: 190 }} rotate={30} className="hidden lg:block" />
              <Sparkle size={26} color="#ffffff" style={{ right: 150, top: 26 }} />
              <Sparkle size={24} style={{ right: 230, top: 250 }} delay=".7s" className="hidden lg:block" />
              <div className="absolute right-3 top-3 h-[110px] w-[110px] lg:right-8 lg:top-10 lg:h-[200px] lg:w-[200px] bob">
                <CoachArt config={avatar} mood="speaking" size="100%" background="#ffd84d" label={`${prefs.coachName}, your coach`} />
              </div>
              <div className="relative flex flex-col gap-3 lg:max-w-[300px]">
                <span className="badge bold self-start">
                  <Star size={14} aria-hidden="true" /> Level {stats.level}
                </span>
                <h2 id="hero-title" className="t-hlg lg:t-dlg pr-[110px] lg:pr-0">
                  {stats.sessionsCompleted === 0 ? `Ready when you are, ${name}!` : doneToday ? `Nice work today, ${name}!` : `Keep it up, ${name}!`}
                </h2>
                <p className="t-b muted">
                  {stats.sessionsCompleted === 0
                    ? 'Your first session takes about five minutes. Your coach will guide you.'
                    : <>You’re {lp.toNext} XP from level {stats.level + 1}.<span className="hidden lg:inline"> One short session gets you closer.</span></>}
                </p>
                <div className="mt-1">
                  <div className="flex items-center justify-between t-label mb-1.5">
                    <span>Level {stats.level}</span>
                    <span>{lp.toNext} XP to next level</span>
                  </div>
                  <div className="bar" role="progressbar" aria-label="Progress to next level" aria-valuenow={Math.round(lp.pct)} aria-valuemin={0} aria-valuemax={100}>
                    <i style={{ width: `${Math.max(4, lp.pct)}%` }} />
                  </div>
                </div>
                <a href="#/practise" className="btn btn-p btn-lg btn-blk mt-2">
                  <Play size={20} fill="currentColor" aria-hidden="true" /> Start practice
                </a>
                <button type="button" onClick={quickStart} className="btn btn-a btn-blk">
                  <Zap size={20} strokeWidth={2.2} aria-hidden="true" /> Quick start
                </button>
              </div>
            </section>

            <section className="order-4 lg:order-none flex flex-col gap-4" aria-labelledby="start-title">
              <SectionHead
                id="start-title"
                title="Start a practice session"
                right={
                  <a href="#/practise" className="btn btn-s btn-sm hidden lg:inline-flex">
                    See all <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                  </a>
                }
              />
              <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 no-scrollbar lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible lg:px-0">
                {SCENARIOS.map((s, i) => (
                  <ScenarioCard key={s.id} scenario={s} className="w-[82%] flex-none snap-start lg:w-auto reveal" style={{ ['--d' as any]: `${i * 60}ms` }} />
                ))}
              </div>
              <a href="#/practise" className="t-label txt-link lg:hidden self-start">
                See all scenarios
              </a>
            </section>

            <section className="order-6 lg:order-none flex flex-col gap-4" aria-labelledby="res-title">
              <SectionHead
                id="res-title"
                title="Daily resources"
                right={
                  <span className="badge f-sunsoft">
                    <Sparkles size={14} aria-hidden="true" /> {resourcesLoading ? 'Preparing…' : 'Fresh today'}
                  </span>
                }
              />
              <div className="flex flex-col gap-3" aria-busy={resourcesLoading}>
                {resources.map((r) => (
                  <ResourceRow key={r.id} resource={r} done={completedResources.includes(r.id)} />
                ))}
              </div>
            </section>
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-5">
            {saved && (
              <section className="card f-sunsoft order-3 lg:order-none flex flex-col gap-4" aria-labelledby="resume-title">
                <div className="flex items-start gap-3">
                  <span className={`tile ${toneClass(savedScenario ? scenarioTone(savedScenario) : 'sky')}`}>
                    {savedScenario ? <Icon name={savedScenario.icon} size={22} /> : <Briefcase size={22} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <h2 id="resume-title" className="t-label">
                      Pick up where you left off
                    </h2>
                    <p className="t-bs muted">
                      {saved.scenarioTitle} · {capitalise(saved.settings.difficulty)} · saved {relativeTime(saved.date)}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn btn-i btn-blk" onClick={() => resumeSession(saved)}>
                  <Play size={18} fill="currentColor" aria-hidden="true" /> Resume session
                </button>
              </section>
            )}

            <div className="order-2 lg:order-none grid grid-cols-2 gap-3 lg:gap-4">
              <div className="stat">
                <span className="flex items-center gap-2 t-label">
                  <Flame size={18} aria-hidden="true" /> Day streak
                </span>
                <span className="t-dlg lg:t-stat" style={{ fontWeight: 800 }}>
                  {streak}
                  <span className="lg:hidden"> {streak === 1 ? 'day' : 'days'}</span>
                </span>
                <span className="t-cap muted lg:hidden">{doneToday ? 'Done for today' : 'Practise today to keep it'}</span>
              </div>
              <a href="#/progress/history" className="stat hover-lift">
                <span className="flex items-center gap-2 t-label">
                  <Clock size={18} aria-hidden="true" /> <span className="lg:hidden">History and stats</span>
                  <span className="hidden lg:inline">Sessions</span>
                </span>
                <span className="t-dlg lg:t-stat" style={{ fontWeight: 800 }}>
                  {stats.sessionsCompleted}
                  <span className="lg:hidden"> {stats.sessionsCompleted === 1 ? 'session' : 'sessions'}</span>
                </span>
                <span className="t-cap muted lg:hidden">See your progress</span>
              </a>
            </div>

            <div className="order-5 lg:order-none">
              <WeeklyChart />
            </div>
            <div className="order-7 lg:order-none">
              <FriendsThisWeek />
            </div>
          </div>
        </div>
      </Page>
    </AppShell>
  );
};

export default Home;
