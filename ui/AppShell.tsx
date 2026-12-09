import React from 'react';
import { BarChart3, Flame, House, Mic, User as UserIcon, Users, Zap } from 'lucide-react';
import { Logo } from './Logo';
import { ProfilePhoto } from './primitives';
import { currentStreak, practisedToday, useStore } from '../state/store';

type Section = 'home' | 'practise' | 'progress' | 'friends' | 'profile';

const NAV: { id: Section; label: string; href: string; icon: React.ElementType; mobile: boolean }[] = [
  { id: 'home', label: 'Home', href: '#/home', icon: House, mobile: true },
  { id: 'practise', label: 'Practise', href: '#/practise', icon: Mic, mobile: true },
  { id: 'progress', label: 'Progress', href: '#/progress', icon: BarChart3, mobile: true },
  { id: 'friends', label: 'Friends', href: '#/friends', icon: Users, mobile: false },
  { id: 'profile', label: 'Profile', href: '#/profile', icon: UserIcon, mobile: true },
];

/** The signed-in frame: a rail on wide screens, a floating pill nav on phones. */
export const AppShell: React.FC<{ section: Section; children: React.ReactNode; hideMobileNav?: boolean }> = ({
  section,
  children,
  hideMobileNav,
}) => {
  const { user, stats, prefs, quickStart } = useStore();
  const streak = currentStreak(stats);
  const done = practisedToday(stats);

  return (
    <div className="min-h-screen flex bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn btn-s btn-sm">
        Skip to content
      </a>
      <aside className="rail hidden lg:flex">
        <a href="#/home" className="flex items-center" style={{ padding: '4px 8px 20px' }} aria-label="WillFlow home">
          <Logo size={40} textSize={24} />
        </a>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ id, label, href, icon: I }) => (
            <a key={id} href={href} className={`ri ${section === id ? 'on' : ''}`} aria-current={section === id ? 'page' : undefined}>
              <I size={22} strokeWidth={2.2} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <div className="flex-1" />
        <div className="card f-sunsoft flex flex-col gap-2">
          <div className="flex items-center gap-2 t-label">
            <Flame size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>{streak === 1 ? '1 day streak' : `${streak} day streak`}</span>
          </div>
          <p className="t-bs muted">
            {done ? 'You practised today. Nice work!' : streak > 0 ? 'Practise today to keep it going.' : 'Practise today to start a streak.'}
          </p>
          <button type="button" className="btn btn-a btn-sm btn-blk" onClick={quickStart}>
            <Zap size={20} strokeWidth={2.2} aria-hidden="true" />
            Quick start
          </button>
        </div>
        {user && (
          <a href="#/profile" className="flex items-center gap-3 rounded-full p-2 mt-2 hover:bg-sunken">
            <ProfilePhoto name={user.name} color={prefs.photoColor} size={44} />
            <span className="flex flex-col min-w-0">
              <span className="t-label truncate">{user.name}</span>
              <span className="t-cap muted">Level {stats.level}</span>
            </span>
          </a>
        )}
      </aside>

      <main id="main" className={`flex-1 min-w-0 overflow-x-clip ${hideMobileNav ? '' : 'pb-28 lg:pb-0'}`}>
        {children}
      </main>

      {!hideMobileNav && (
        <nav className="bnav lg:hidden" aria-label="Main">
          {NAV.filter((n) => n.mobile).map(({ id, label, href, icon: I }) => (
            <a key={id} href={href} className={section === id || (id === 'home' && section === 'friends') ? 'on' : ''} aria-current={section === id ? 'page' : undefined}>
              <I size={22} strokeWidth={2.2} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
};

/** Standard page padding and width inside the shell. */
export const Page: React.FC<{ children: React.ReactNode; className?: string; wide?: boolean }> = ({ children, className, wide }) => (
  <div className={`mx-auto w-full ${wide ? 'max-w-[1080px]' : 'max-w-[1000px]'} px-4 sm:px-6 lg:px-10 pt-5 lg:pt-10 pb-10 ${className || ''}`}>
    {children}
  </div>
);
