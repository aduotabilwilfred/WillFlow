import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Eye, EyeOff, Info, Loader2, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { CoachArt } from '../ui/Coach';
import { Blob, Sparkle } from '../ui/primitives';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { DEFAULT_USER_STATS } from '../constants';
import { User } from '../types';
import { checkAccountExists, EmailValidationResult, verifyDomainReputation } from '../services/validation';

type Mode = 'signup' | 'login' | 'forgot' | 'reset';

const ART_TONE: Record<Mode, string> = { signup: 'f-sky', login: 'f-pink', forgot: 'f-mint', reset: 'f-mint' };

const readDb = (): any[] => {
  try {
    return JSON.parse(localStorage.getItem('willflow_users_db') || '[]');
  } catch {
    return [];
  }
};

const Hint: React.FC<{ kind: 'ok' | 'bad' | 'info'; children: React.ReactNode; id?: string }> = ({ kind, children, id }) => (
  <p id={id} className={`hint ${kind === 'ok' ? 'txt-ok' : kind === 'bad' ? 'txt-bad' : 'muted'}`}>
    {kind === 'ok' ? <Check size={16} strokeWidth={2.4} aria-hidden="true" /> : kind === 'bad' ? <X size={16} strokeWidth={2.4} aria-hidden="true" /> : <Info size={16} aria-hidden="true" />}
    <span>{children}</span>
  </p>
);

const PasswordInput: React.FC<{
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  bad?: boolean;
  autoComplete: string;
  describedBy?: string;
}> = ({ id, value, onChange, placeholder, bad, autoComplete, describedBy }) => {
  const [show, setShow] = useState(false);
  return (
    <div className={`input ${bad ? 'bad' : ''}`}>
      <Lock size={20} strokeWidth={2.2} aria-hidden="true" />
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={bad || undefined}
        aria-describedby={describedBy}
      />
      <button type="button" className="input-icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </div>
  );
};

/** Six single-digit boxes that behave like one field (paste, backspace, arrows). */
const CodeInput: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');
  const set = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join('').slice(0, 6));
  };
  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Recovery code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="code-box min-w-0 flex-1"
          style={{ maxWidth: 56 }}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={d}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (!v) return set(i, '');
            set(i, v[v.length - 1]);
            refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i]) refs.current[i - 1]?.focus();
            if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus();
            if (e.key === 'ArrowRight') refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
            if (text) {
              e.preventDefault();
              onChange(text);
              refs.current[Math.min(5, text.length)]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
};

const Art: React.FC<{ mode: Mode }> = ({ mode }) => {
  const { avatar, prefs } = useStore();
  return (
    <div className={`relative hidden lg:block w-[52%] max-w-[700px] overflow-hidden border-r-[2.5px] border-outline ${ART_TONE[mode]}`}>
      <Blob size={300} color="#ffffff" style={{ right: 0, top: -90 }} rotate={20} />
      <Blob size={380} color="#ffd84d" style={{ left: -110, bottom: 100 }} />
      <Sparkle size={44} color="#ffffff" style={{ left: 66, top: 66 }} />
      <Sparkle size={34} style={{ right: 96, top: 146 }} delay=".6s" />
      <Sparkle size={38} color="#ffffff" style={{ right: 96, bottom: 184 }} delay="1.2s" />
      <a href="#/" className="absolute left-12 top-11" aria-label="WillFlow">
        <Logo size={44} textSize={28} />
      </a>
      <div className="absolute left-[22%] top-[19%] bob">
        <CoachArt config={avatar} mood={mode === 'login' ? 'idle' : 'speaking'} size={360} background="#ffd84d" />
      </div>
      <div className="absolute bottom-12 left-12 right-12">
        <p className="t-hlg">“Take your time. I’m listening.”</p>
        <p className="t-b mt-1" style={{ opacity: 0.8 }}>
          {prefs.coachName}, your WillFlow coach
        </p>
      </div>
    </div>
  );
};

export const AuthPage: React.FC<{ mode: Mode }> = ({ mode }) => {
  const { signIn, prefs } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => sessionStorage.getItem('willflow_reset_email') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [check, setCheck] = useState<EmailValidationResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [exists, setExists] = useState<boolean | null>(null);
  const [error, setError] = useState<{ title: string; text: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setTried(false);
    setPassword('');
    setConfirm('');
  }, [mode]);

  // Debounced email check: format, typo suggestion, domain, and whether an account exists.
  useEffect(() => {
    if (mode === 'reset') return;
    setCheck(null);
    setExists(null);
    if (email.trim().length < 6 || !email.includes('@')) {
      setChecking(false);
      return;
    }
    setChecking(true);
    let live = true;
    const t = window.setTimeout(async () => {
      const r = await verifyDomainReputation(email);
      if (!live) return;
      setCheck(r);
      if (r.isValid) setExists(checkAccountExists(email));
      setChecking(false);
    }, 450);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [email, mode]);

  const strong = password.length >= 8 && /\d|[^a-zA-Z]/.test(password);
  const pwTooShort = password.length > 0 && password.length < 6;
  const mismatch = confirm.length > 0 && confirm !== password;

  const emailHint = () => {
    if (mode === 'reset') return null;
    if (checking)
      return (
        <p className="hint muted" role="status">
          <Loader2 size={16} className="spin" aria-hidden="true" /> Checking…
        </p>
      );
    if (!check) return null;
    if (check.suggestion)
      return (
        <p className="hint muted">
          <Info size={16} aria-hidden="true" />
          <span>
            Did you mean{' '}
            <button type="button" className="txt-link font-bold" onClick={() => setEmail(check.suggestion!)}>
              {check.suggestion}
            </button>
            ?
          </span>
        </p>
      );
    if (!check.isValid) return <Hint kind="bad">{check.error}</Hint>;
    if (mode === 'signup') return exists ? <Hint kind="bad">An account with this email already exists. Log in instead.</Hint> : <Hint kind="ok">Looks good. No account with this email yet.</Hint>;
    return exists ? <Hint kind="ok">Account found</Hint> : <Hint kind="bad">No account with this email.</Hint>;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    const db = readDb();

    try {
      if (mode !== 'reset') {
        const r = check || (await verifyDomainReputation(email));
        if (!r.isValid) throw { title: 'Check your email.', text: r.error || 'Please enter a valid email.' };
      }
      setBusy(true);
      await new Promise((r) => setTimeout(r, 500));

      if (mode === 'signup') {
        if (!name.trim()) throw { title: 'Add your name.', text: 'Your coach uses it to greet you.' };
        if (db.some((u) => u.email.toLowerCase() === cleanEmail)) throw { title: 'You already have an account.', text: 'Log in with this email instead.' };
        if (password.trim().length < 6) throw { title: 'Password too short.', text: 'Use at least 6 characters.' };
        if (password !== confirm) throw { title: 'Passwords do not match.', text: 'Type the same password twice.' };
        const user: User = { id: Date.now().toString(), name: name.trim(), email: cleanEmail, friends: [], stats: DEFAULT_USER_STATS, history: [] };
        db.push({ ...user, password: password.trim() });
        localStorage.setItem('willflow_users_db', JSON.stringify(db));
        signIn(user);
        navigate(prefs.goal ? '/home' : '/start/goal', { replace: true });
      } else if (mode === 'login') {
        if (!password.trim()) throw { title: 'Enter your password.', text: 'Or reset it below.' };
        const found = db.find((u) => u.email.toLowerCase() === cleanEmail);
        if (!found) throw { title: 'No account found.', text: 'Check the email, or create an account.' };
        if (found.password !== password.trim()) throw { title: 'Incorrect password.', text: 'Check it and try again, or reset it below.' };
        const { password: _pw, ...safe } = found;
        signIn(safe as User);
        navigate('/home', { replace: true });
      } else if (mode === 'forgot') {
        if (!db.some((u) => u.email.toLowerCase() === cleanEmail)) throw { title: 'No account found.', text: 'Check the email and try again.' };
        sessionStorage.setItem('willflow_reset_email', cleanEmail);
        setNotice('sent');
        setTimeout(() => navigate('/reset'), 1200);
      } else {
        if (code.length < 6) throw { title: 'Enter the code.', text: 'It has six digits.' };
        if (password.trim().length < 6) throw { title: 'Password too short.', text: 'Use at least 6 characters.' };
        const i = db.findIndex((u) => u.email.toLowerCase() === cleanEmail);
        if (i < 0) throw { title: 'Account not found.', text: 'Start again from “Forgot password”.' };
        db[i].password = password.trim();
        localStorage.setItem('willflow_users_db', JSON.stringify(db));
        sessionStorage.removeItem('willflow_reset_email');
        setNotice('reset');
        setTimeout(() => navigate('/login'), 1400);
      }
    } catch (err: any) {
      setError(err?.title ? err : { title: 'Something went wrong.', text: String(err?.message || err) });
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<Mode, [string, string]> = {
    signup: ['Create your account', 'It takes a minute. No card needed.'],
    login: ['Welcome back', 'Your coach saved your seat.'],
    forgot: ['Forgot your password?', 'Enter your email and we will send a recovery code.'],
    reset: ['Choose a new password', 'Enter the code we sent and pick something you will remember.'],
  };
  const passwordBad = (mode === 'login' && error?.title === 'Incorrect password.') || ((mode === 'reset' || mode === 'signup') && pwTooShort && tried);

  return (
    <div className="min-h-screen flex bg-canvas">
      <Art mode={mode} />
      <div className="flex flex-1 justify-center overflow-y-auto">
        <div className="flex w-full max-w-[460px] flex-col px-5 pt-5 pb-8 lg:justify-center lg:py-12">
          <a href="#/" className="lg:hidden" aria-label="WillFlow">
            <Logo size={36} textSize={22} />
          </a>
          <h1 className="t-dlg mt-8 lg:mt-0">{titles[mode][0]}</h1>
          <p className="t-b muted mt-2">{titles[mode][1]}</p>

          <form className="mt-5 flex flex-col gap-4" onSubmit={submit} noValidate>
            {error && (
              <div className="banner f-bad" role="alert">
                <AlertTriangle size={20} className="flex-none" aria-hidden="true" />
                <span>
                  <b>{error.title}</b> {error.text}
                </span>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="lbl" htmlFor="full-name">
                  Full name
                </label>
                <div className="input">
                  <UserIcon size={20} strokeWidth={2.2} aria-hidden="true" />
                  <input id="full-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sam Okafor" autoComplete="name" />
                </div>
              </div>
            )}

            <div>
              <label className="lbl" htmlFor="email">
                Email
              </label>
              <div className={`input ${mode === 'reset' ? 'locked' : ''}`}>
                <Mail size={20} strokeWidth={2.2} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  readOnly={mode === 'reset'}
                />
                {mode === 'reset' && <span className="t-cap muted">Locked</span>}
              </div>
              <div aria-live="polite">{emailHint()}</div>
            </div>

            {mode === 'forgot' && notice === 'sent' && (
              <div className="banner f-ok" role="status">
                <Check size={20} className="flex-none" aria-hidden="true" />
                <span>
                  <b>Code sent.</b> Check your inbox for a six-digit recovery code.
                </span>
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <span className="lbl">Recovery code</span>
                <CodeInput value={code} onChange={setCode} />
              </div>
            )}

            {mode !== 'forgot' && (
              <div className={mode === 'signup' ? 'grid gap-4 lg:grid-cols-2' : ''}>
                <div>
                  <label className="lbl" htmlFor="password">
                    {mode === 'reset' ? 'New password' : 'Password'}
                  </label>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={setPassword}
                    placeholder={mode === 'login' ? 'Your password' : 'At least 6 characters'}
                    bad={passwordBad}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    describedBy="password-hint"
                  />
                  <div id="password-hint" aria-live="polite">
                    {mode !== 'login' && password.length > 0 && (pwTooShort ? <Hint kind="bad">Password must be at least 6 characters long.</Hint> : strong ? <Hint kind="ok">Strong enough</Hint> : <Hint kind="info">Add a number or symbol to make it stronger.</Hint>)}
                  </div>
                </div>
                {mode === 'signup' && (
                  <div>
                    <label className="lbl" htmlFor="confirm-password">
                      Confirm password
                    </label>
                    <PasswordInput id="confirm-password" value={confirm} onChange={setConfirm} placeholder="Type it again" bad={mismatch} autoComplete="new-password" describedBy="confirm-hint" />
                    <div id="confirm-hint" aria-live="polite">
                      {mismatch && <Hint kind="bad">Passwords do not match.</Hint>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === 'login' && (
              <a href="#/forgot" className="t-label txt-link self-start" onClick={() => sessionStorage.removeItem('willflow_reset_email')}>
                Forgot password?
              </a>
            )}

            {mode === 'reset' && notice === 'reset' && (
              <div className="banner f-ok" role="status">
                <Check size={20} className="flex-none" aria-hidden="true" />
                <span>
                  <b>Password updated.</b> Taking you to log in…
                </span>
              </div>
            )}

            <button type="submit" className="btn btn-p btn-lg btn-blk" disabled={busy}>
              {busy && <Loader2 size={20} className="spin" aria-hidden="true" />}
              {mode === 'signup' ? 'Create account' : mode === 'login' ? 'Log in' : mode === 'forgot' ? 'Send recovery code' : 'Reset password'}
            </button>
          </form>

          <div className="flex-1 min-h-10 lg:hidden" />
          <div className="mt-5 text-center">
            {mode === 'signup' && (
              <p className="t-b muted">
                Already have an account?{' '}
                <a className="txt-link font-bold" href="#/login">
                  Log in
                </a>
              </p>
            )}
            {mode === 'login' && (
              <p className="t-b muted">
                New here?{' '}
                <a className="txt-link font-bold" href="#/signup">
                  Create an account
                </a>
              </p>
            )}
            {(mode === 'forgot' || mode === 'reset') && (
              <a href="#/login" className="inline-flex items-center gap-2 t-label">
                <ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true" /> Back to log in
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
