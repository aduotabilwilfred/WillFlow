import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './state/store';
import { match, navigate, useRoute } from './state/router';
import { CoachStep, GoalStep, MicStep, Welcome } from './pages/Onboarding';
import { AuthPage } from './pages/Auth';
import Home from './pages/Home';
import Library from './pages/Library';
import Setup from './pages/Setup';
import Builder from './pages/Builder';
import Session from './pages/Session';
import Results, { ReportView } from './pages/Report';
import Progress from './pages/Progress';
import Friends from './pages/Friends';
import Profile from './pages/Profile';
import CoachEditor from './pages/CoachEditor';
import ResourcePage from './pages/Resource';

const PUBLIC = ['/', '/start/goal', '/start/mic', '/start/coach', '/signup', '/login', '/forgot', '/reset'];
const AUTH_ONLY_PUBLIC = ['/', '/signup', '/login', '/forgot', '/reset'];

const Routes: React.FC = () => {
  const path = useRoute();
  const { user } = useStore();

  const redirect = !user && !PUBLIC.includes(path) ? '/' : user && AUTH_ONLY_PUBLIC.includes(path) ? '/home' : null;

  useEffect(() => {
    if (redirect) navigate(redirect, { replace: true });
  }, [redirect]);

  // Each screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  if (redirect) return null;

  switch (path) {
    case '/':
      return <Welcome />;
    case '/start/goal':
      return <GoalStep />;
    case '/start/mic':
      return <MicStep />;
    case '/start/coach':
      return <CoachStep />;
    case '/signup':
      return <AuthPage mode="signup" />;
    case '/login':
      return <AuthPage mode="login" />;
    case '/forgot':
      return <AuthPage mode="forgot" />;
    case '/reset':
      return <AuthPage mode="reset" />;
    case '/home':
      return <Home />;
    case '/practise':
      return <Library />;
    case '/practise/new':
      return <Builder />;
    case '/session':
      return <Session />;
    case '/results':
      return <Results />;
    case '/progress':
      return <Progress view="overview" />;
    case '/progress/history':
      return <Progress view="history" />;
    case '/friends':
      return <Friends />;
    case '/profile':
      return <Profile />;
    case '/profile/coach':
      return <CoachEditor />;
  }

  let p: Record<string, string> | null;
  if ((p = match('/practise/:id/setup', path))) return <Setup key={p.id} scenarioId={p.id} />;
  if ((p = match('/practise/:id/edit', path))) return <Builder key={p.id} editId={p.id} />;
  if ((p = match('/progress/report/:id', path))) return <ReportView key={p.id} itemId={p.id} />;
  if ((p = match('/resource/:id', path))) return <ResourcePage key={p.id} id={p.id} />;

  return <NotFound />;
};

const NotFound: React.FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
    <h1 className="t-dlg">Page not found</h1>
    <p className="t-b muted">That link does not go anywhere.</p>
    <a href="#/home" className="btn btn-p mt-2">
      Go home
    </a>
  </div>
);

const App: React.FC = () => (
  <StoreProvider>
    <Routes />
  </StoreProvider>
);

export default App;
