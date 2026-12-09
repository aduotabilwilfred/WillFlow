import React, { useState } from 'react';
import {
  BarChart3, Bell, Captions, Check, Download, LogOut, Mic, Monitor, Moon, Pencil, Shield, Star, Sun, Trash2, User as UserIcon, Wind,
} from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { Modal, ProfilePhoto, Switch } from '../ui/primitives';
import { CoachArt } from '../ui/Coach';
import { useStore } from '../state/store';
import { getVoiceMetadata, PHOTO_COLORS } from '../constants';
import { Preferences, ThemePreference } from '../types';

const ToggleRow: React.FC<{ icon: React.ElementType; title: string; text: string; on: boolean; onChange: (v: boolean) => void }> = ({ icon: I, title, text, on, onChange }) => (
  <div className="flex items-center gap-3">
    <span className="tile tile-sm f-sunsoft">
      <I size={20} aria-hidden="true" />
    </span>
    <span className="flex-1 min-w-0">
      <span className="t-label block">{title}</span>
      <span className="t-bs muted block">{text}</span>
    </span>
    <Switch on={on} onChange={onChange} label={title} />
  </div>
);

const Profile: React.FC = () => {
  const { user, stats, avatar, prefs, setPrefs, signOut, deleteAccount, updateDetails, customScenarios } = useStore();
  const [modal, setModal] = useState<null | 'photo' | 'details' | 'voice' | 'delete' | 'logout'>(null);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');
  if (!user) return null;
  const voice = prefs.lastSettings?.voiceName || 'Kore';

  const toggle = (key: keyof Preferences) => (v: boolean) => setPrefs({ [key]: v } as Partial<Preferences>);

  const download = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      user: { ...user },
      preferences: prefs,
      coach: avatar,
      customScenarios,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `willflow-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const account = (
    <section className="card flex flex-col gap-4" aria-labelledby="acc-title">
      <h2 id="acc-title" className="t-hmd">
        Account
      </h2>
      <div className="flex items-center gap-4">
        <ProfilePhoto name={user.name} color={prefs.photoColor} size={72} />
        <div className="min-w-0">
          <p className="t-hsm truncate">{user.name}</p>
          <p className="t-bs muted truncate">{user.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <span className="badge bold f-sun">
              <Star size={12} aria-hidden="true" /> Level {stats.level}
            </span>
            <span className="badge">{stats.sessionsCompleted} sessions</span>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-s btn-sm" onClick={() => setModal('photo')}>
          <Pencil size={16} aria-hidden="true" /> Change photo
        </button>
        <button
          type="button"
          className="btn btn-s btn-sm"
          onClick={() => {
            setName(user.name);
            setEmail(user.email);
            setDetailsError(null);
            setModal('details');
          }}
        >
          <UserIcon size={16} aria-hidden="true" /> Edit details
        </button>
      </div>
    </section>
  );

  const coach = (
    <section className="card f-sunsoft flex flex-col gap-4" aria-labelledby="coach-title">
      <div className="flex items-center gap-4">
        <CoachArt config={avatar} mood="idle" size={64} background="#6ea8fe" label="" />
        <div>
          <h2 id="coach-title" className="t-hsm">
            Your coach: {prefs.coachName}
          </h2>
          <p className="t-bs muted">
            Voice {voice} · {getVoiceMetadata(voice).style}
          </p>
        </div>
      </div>
      <a href="#/profile/coach" className="btn btn-i btn-blk">
        <Pencil size={18} aria-hidden="true" /> Edit coach
      </a>
    </section>
  );

  const practice = (
    <section className="card flex flex-col gap-4" aria-labelledby="practice-title">
      <h2 id="practice-title" className="t-hmd">
        Practice
      </h2>
      <ToggleRow icon={BarChart3} title="Show live metrics" text="Fillers and pauses appear during a session. Off keeps it calm." on={prefs.showLiveMetrics} onChange={toggle('showLiveMetrics')} />
      <ToggleRow icon={Bell} title="Daily reminder" text="A gentle nudge on Home in the evening if you haven’t practised." on={prefs.dailyReminder} onChange={toggle('dailyReminder')} />
      <ToggleRow icon={Captions} title="Captions on by default" text="See what your coach says as it speaks." on={prefs.captionsByDefault} onChange={toggle('captionsByDefault')} />
      <ToggleRow icon={Mic} title="Save my recordings" text="Keep audio so you can replay and download it." on={prefs.saveRecordings} onChange={toggle('saveRecordings')} />
    </section>
  );

  const themes: { id: ThemePreference; label: string; icon: React.ElementType }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'Match my device', icon: Monitor },
  ];

  const look = (
    <section className="card flex flex-col gap-4" aria-labelledby="look-title">
      <h2 id="look-title" className="t-hmd">
        Look and feel
      </h2>
      <div>
        <p className="lbl" id="theme-lbl">
          Theme
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="theme-lbl">
          {themes.map(({ id, label, icon: I }) => (
            <button key={id} type="button" role="radio" aria-checked={prefs.theme === id} className={`chip ${prefs.theme === id ? 'on' : ''}`} onClick={() => setPrefs({ theme: id })}>
              {id !== 'system' && <I size={16} aria-hidden="true" />} {label}
            </button>
          ))}
        </div>
      </div>
      <ToggleRow icon={Wind} title="Reduce motion" text="Calms the coach, the breathing orb and the sparkles." on={prefs.reduceMotion} onChange={toggle('reduceMotion')} />
    </section>
  );

  const privacy = (
    <section className="card flex flex-col gap-4" aria-labelledby="privacy-title">
      <h2 id="privacy-title" className="t-hmd">
        Privacy and account
      </h2>
      <p className="t-bs muted">Your coach only listens during a session.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-s btn-sm" onClick={download}>
          <Download size={16} aria-hidden="true" /> Download my data
        </button>
        <button type="button" className="btn btn-s btn-sm" onClick={() => setModal('voice')}>
          <Shield size={16} aria-hidden="true" /> How we use your voice
        </button>
      </div>
      <div className="divider" />
      <button type="button" className="btn btn-g btn-blk" onClick={() => setModal('logout')}>
        <LogOut size={18} aria-hidden="true" /> Log out
      </button>
      <button
        type="button"
        className="btn btn-s btn-sm btn-blk"
        onClick={() => {
          setConfirmText('');
          setModal('delete');
        }}
      >
        <Trash2 size={16} aria-hidden="true" /> Delete account
      </button>
    </section>
  );

  return (
    <AppShell section="profile">
      <Page wide>
        <h1 className="t-dlg">Profile</h1>
        <p className="t-b muted mt-1 hidden lg:block">Your account, your coach and how WillFlow behaves.</p>

        <div className="mt-5 flex flex-col gap-4 lg:hidden">
          {account}
          {coach}
          {practice}
          {look}
          {privacy}
        </div>
        <div className="mt-6 hidden items-start gap-6 lg:grid lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            {account}
            {coach}
            {privacy}
          </div>
          <div className="flex flex-col gap-5">
            {practice}
            {look}
          </div>
        </div>

        <Modal open={modal === 'photo'} onClose={() => setModal(null)} labelledBy="photo-title">
          <h2 id="photo-title" className="t-hmd">
            Profile photo
          </h2>
          <p className="t-bs muted mt-1">Your initial on a colour. Friends see this next to your name.</p>
          <div className="mt-4 flex items-center gap-4">
            <ProfilePhoto name={user.name} color={prefs.photoColor} size={72} />
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Photo colour">
              {PHOTO_COLORS.map((c, i) => (
                <button key={c} type="button" role="radio" aria-checked={prefs.photoColor === c} aria-label={`Colour ${i + 1}`} className={`sw ${prefs.photoColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setPrefs({ photoColor: c })}>
                  {prefs.photoColor === c && <Check size={18} strokeWidth={3} color="#1a1a2e" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="btn btn-p btn-blk mt-5" onClick={() => setModal(null)}>
            Done
          </button>
        </Modal>

        <Modal open={modal === 'details'} onClose={() => setModal(null)} labelledBy="details-title">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const err = updateDetails(name, email);
              setDetailsError(err);
              if (!err) setModal(null);
            }}
          >
            <h2 id="details-title" className="t-hmd">
              Edit details
            </h2>
            {detailsError && (
              <div className="banner f-bad" role="alert">
                {detailsError}
              </div>
            )}
            <div>
              <label className="lbl" htmlFor="d-name">
                Full name
              </label>
              <div className="input">
                <input id="d-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            </div>
            <div>
              <label className="lbl" htmlFor="d-email">
                Email
              </label>
              <div className="input">
                <input id="d-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>
            </div>
            <button type="submit" className="btn btn-p btn-blk">
              Save details
            </button>
            <button type="button" className="btn btn-s btn-blk" onClick={() => setModal(null)}>
              Cancel
            </button>
          </form>
        </Modal>

        <Modal open={modal === 'voice'} onClose={() => setModal(null)} labelledBy="voice-title">
          <h2 id="voice-title" className="t-hmd">
            How we use your voice
          </h2>
          <ul className="mt-3 flex flex-col gap-2 t-bs">
            <li>• Your microphone is only on while a practice session is running. You can mute or pause at any time.</li>
            <li>• Your voice is streamed to Google’s Gemini service so the coach can hear and answer you.</li>
            <li>• Transcripts and scores are saved in this browser so you can see your progress. Download or delete them here.</li>
            <li>• Recordings stay in your browser until you leave the results screen, unless you download them.</li>
          </ul>
          <button type="button" className="btn btn-p btn-blk mt-5" onClick={() => setModal(null)}>
            Got it
          </button>
        </Modal>

        <Modal open={modal === 'logout'} onClose={() => setModal(null)} labelledBy="logout-title">
          <h2 id="logout-title" className="t-hmd">
            Log out?
          </h2>
          <p className="t-b muted mt-2">Your progress stays saved. Log in again with {user.email}.</p>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="btn btn-p btn-blk" onClick={signOut}>
              <LogOut size={18} aria-hidden="true" /> Log out
            </button>
            <button type="button" className="btn btn-s btn-blk" onClick={() => setModal(null)}>
              Stay
            </button>
          </div>
        </Modal>

        <Modal open={modal === 'delete'} onClose={() => setModal(null)} labelledBy="delete-title">
          <h2 id="delete-title" className="t-hmd">
            Delete your account?
          </h2>
          <p className="t-b muted mt-2">This removes your profile, history, coach and custom scenarios from this browser. You cannot undo it.</p>
          <label className="lbl mt-4" htmlFor="confirm-del">
            Type DELETE to confirm
          </label>
          <div className="input">
            <input id="confirm-del" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="btn btn-p btn-blk" style={{ background: 'var(--danger)', color: '#fff' }} disabled={confirmText.trim().toUpperCase() !== 'DELETE'} onClick={deleteAccount}>
              <Trash2 size={18} aria-hidden="true" /> Delete account
            </button>
            <button type="button" className="btn btn-s btn-blk" onClick={() => setModal(null)}>
              Keep my account
            </button>
          </div>
        </Modal>
      </Page>
    </AppShell>
  );
};

export default Profile;
