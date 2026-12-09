import React, { useState } from 'react';
import { Check, Crown, Link2, Phone, Plus, Trophy, Users, Zap } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { Modal, ProfilePhoto, Tabs } from '../ui/primitives';
import { useStore } from '../state/store';
import { navigate } from '../state/router';

const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

const Friends: React.FC = () => {
  const { user, stats, prefs, addFriend } = useStore();
  const [tab, setTab] = useState<'partners' | 'leaderboard'>('leaderboard');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  if (!user) return null;

  const slug = user.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'me';
  const fullLink = `${window.location.origin}/#/signup?invite=${slug}`;
  const link = fullLink.replace(/^https?:\/\//, '');
  const rows = [
    ...user.friends.map((f) => ({ id: f.id, name: f.name, level: f.level, xp: f.xp, me: false, color: f.avatarConfig.backgroundColor })),
    { id: 'me', name: 'You', level: stats.level, xp: stats.xp, me: true, color: prefs.photoColor },
  ].sort((a, b) => b.xp - a.xp);
  const myRank = rows.findIndex((r) => r.me) + 1;
  const above = myRank > 1 ? rows[myRank - 2] : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addFriend(name.trim());
    setName('');
    setAdding(false);
  };

  const partners = (
    <div className="flex flex-col gap-3">
      {user.friends.length === 0 && (
        <div className="card f-sunken text-center">
          <p className="t-hsm">No partners yet</p>
          <p className="t-bs muted mt-1">Invite a friend to practise together and cheer each other on.</p>
          <button type="button" className="btn btn-p btn-sm mt-3" onClick={() => setAdding(true)}>
            <Plus size={18} aria-hidden="true" /> Add friend
          </button>
        </div>
      )}
      {user.friends.map((f) => (
        <div key={f.id} className="list-row">
          <ProfilePhoto name={f.name} color={f.avatarConfig.backgroundColor} size={44} online={f.isOnline} />
          <span className="flex-1 min-w-0">
            <span className="t-label block truncate">{f.name}</span>
            <span className="t-cap muted block">{f.isOnline ? 'Online now' : `Last seen ${f.lastActive.toLowerCase()}`}</span>
          </span>
          <a href="#/practise/debate/setup" className="btn btn-s btn-sm" aria-label={`Practise the same drill as ${f.name}`}>
            <Phone size={16} aria-hidden="true" /> Practise
          </a>
        </div>
      ))}
    </div>
  );

  const leaderboard = (
    <div className="flex flex-col gap-3">
      <div className="banner f-sunsoft">
        <Trophy size={22} className="flex-none" aria-hidden="true" />
        <span>
          {myRank === 1 ? (
            <>
              <b>You’re top of the board.</b> {rows.length > 1 ? 'Keep practising to stay there.' : 'Add friends to compete.'}
            </>
          ) : (
            <>
              <b>You’re {ordinal(myRank)} this week.</b> {above ? `${above.xp - stats.xp + 1} XP gets you past ${above.name}.` : ''}
            </>
          )}
        </span>
      </div>
      {rows.map((r, i) => (
        <div key={r.id} className={`list-row ${r.me ? 'f-sunsoft' : ''}`}>
          <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl border-[2.5px] border-outline t-label ${i === 0 ? 'f-sun' : 'bg-surface'}`}>
            {i === 0 ? <Crown size={18} aria-label="First place" /> : i + 1}
          </span>
          <ProfilePhoto name={r.me ? user.name : r.name} color={r.color} size={44} />
          <span className="flex-1 min-w-0">
            <span className="t-label block truncate">{r.name}</span>
            <span className="t-cap muted block">Lvl {r.level}</span>
          </span>
          <span className="t-label">{r.xp.toLocaleString()} XP</span>
        </div>
      ))}
    </div>
  );

  const invite = (
    <div className="card f-sunsoft flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="tile f-sky">
          <Users size={22} aria-hidden="true" />
        </span>
        <div>
          <h2 className="t-hsm">Invite a friend</h2>
          <p className="t-bs muted">Share your link and practise together.</p>
        </div>
      </div>
      <div className="input locked" style={{ background: 'var(--surface)' }}>
        <Link2 size={18} aria-hidden="true" />
        <input value={link} readOnly aria-label="Your invite link" onFocus={(e) => e.currentTarget.select()} />
      </div>
      <button type="button" className="btn btn-i btn-blk" onClick={copy} aria-live="polite">
        {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />} {copied ? 'Link copied' : 'Copy link'}
      </button>
      <button type="button" className="btn btn-blk" style={{ background: 'transparent' }} onClick={() => setAdding(true)}>
        <Plus size={18} aria-hidden="true" /> Add by username
      </button>
    </div>
  );

  const challenge = (
    <div className="card flex flex-col gap-3">
      <h2 className="flex items-center gap-2 t-hmd">
        <Zap size={22} aria-hidden="true" /> Challenge a friend
      </h2>
      <p className="t-bs muted">Pick a 5 minute fluency drill and see who has fewer fillers.</p>
      <button type="button" className="btn btn-a btn-blk" onClick={() => navigate('/practise/debate/setup')}>
        <Zap size={18} aria-hidden="true" /> Start a challenge
      </button>
    </div>
  );

  return (
    <AppShell section="friends">
      <Page wide>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="t-dlg">Friends</h1>
            <p className="t-b muted mt-1">Practise together and cheer each other on.</p>
          </div>
          <button type="button" className="btn btn-p hidden lg:inline-flex" onClick={() => setAdding(true)}>
            <Plus size={20} aria-hidden="true" /> Add friend
          </button>
        </div>

        <div className="mt-6 hidden items-start gap-6 lg:grid lg:grid-cols-[1fr_1fr_340px]">
          <section className="flex flex-col gap-3">
            <h2 className="t-hmd">Partners</h2>
            {partners}
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 t-hmd">
              <Crown size={22} aria-hidden="true" /> Leaderboard
            </h2>
            {leaderboard}
          </section>
          <div className="flex flex-col gap-4">
            {invite}
            {challenge}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:hidden">
          {invite}
          <Tabs
            value={tab}
            onChange={setTab}
            label="Friends view"
            options={[
              { id: 'partners', label: 'Partners' },
              { id: 'leaderboard', label: <><Crown size={16} aria-hidden="true" /> Leaderboard</> },
            ]}
          />
          {tab === 'partners' ? partners : leaderboard}
          {challenge}
        </div>

        <Modal open={adding} onClose={() => setAdding(false)} labelledBy="add-title">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <h2 id="add-title" className="t-hmd">
              Add a friend
            </h2>
            <div>
              <label className="lbl" htmlFor="friend-name">
                Their name or username
              </label>
              <div className="input">
                <input id="friend-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya" maxLength={40} autoComplete="off" />
              </div>
            </div>
            <button type="submit" className="btn btn-p btn-blk" disabled={!name.trim()}>
              <Plus size={18} aria-hidden="true" /> Add friend
            </button>
            <button type="button" className="btn btn-s btn-blk" onClick={() => setAdding(false)}>
              Cancel
            </button>
          </form>
        </Modal>
      </Page>
    </AppShell>
  );
};

export default Friends;
