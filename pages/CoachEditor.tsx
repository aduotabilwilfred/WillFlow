import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { BackLink, Blob, Sparkle, Tabs } from '../ui/primitives';
import { CoachArt } from '../ui/Coach';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { AvatarConfig } from '../types';
import { AVATAR_OPTIONS, DEFAULT_COACH_NAME } from '../constants';

type Tab = 'body' | 'hair' | 'style';
const HAIR: AvatarConfig['hairStyle'][] = ['short', 'spiky', 'curly', 'long', 'bun', 'bald'];
const ACCESSORIES: AvatarConfig['accessory'][] = ['none', 'glasses', 'headset'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const Swatches: React.FC<{ label: string; colors: string[]; value: string; onPick: (c: string) => void }> = ({ label, colors, value, onPick }) => (
  <div>
    <p className="lbl" id={`sw-${label}`}>
      {label}
    </p>
    <div className="flex flex-wrap gap-3" role="radiogroup" aria-labelledby={`sw-${label}`}>
      {colors.map((c, i) => {
        const on = value.toLowerCase() === c.toLowerCase();
        return (
          <button key={c} type="button" role="radio" aria-checked={on} aria-label={`${label} ${i + 1}`} className={`sw ${on ? 'on' : ''}`} style={{ background: c }} onClick={() => onPick(c)}>
            {on && <Check size={20} strokeWidth={3} color={i === 0 && label === 'Hair colour' ? '#fff' : '#1a1a2e'} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  </div>
);

const Chips = <T extends string>({ label, options, value, onPick }: { label: string; options: T[]; value: T; onPick: (v: T) => void }) => (
  <div>
    <p className="lbl" id={`ch-${label}`}>
      {label}
    </p>
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={`ch-${label}`}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} className={`chip ${value === o ? 'on' : ''}`} onClick={() => onPick(o)}>
          {cap(o)}
        </button>
      ))}
    </div>
  </div>
);

const CoachEditor: React.FC = () => {
  const { avatar, setAvatar, prefs, setPrefs } = useStore();
  const [draft, setDraft] = useState<AvatarConfig>(avatar);
  const [name, setName] = useState(prefs.coachName || DEFAULT_COACH_NAME);
  const [tab, setTab] = useState<Tab>('hair');
  const set = (patch: Partial<AvatarConfig>) => setDraft((d) => ({ ...d, ...patch }));
  const coachName = name.trim() || DEFAULT_COACH_NAME;

  const save = () => {
    setAvatar(draft);
    setPrefs({ coachName: coachName.slice(0, 24) });
    navigate('/profile');
  };

  const nameField = (
    <div>
      <label className="lbl" htmlFor="coach-name">
        Coach name
      </label>
      <div className="input">
        <input id="coach-name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder={DEFAULT_COACH_NAME} />
      </div>
    </div>
  );

  const preview = (
    <div className="relative overflow-hidden rounded-[32px] border-[2.5px] border-outline f-sky" style={{ aspectRatio: '1.05 / 1' }}>
      <Blob size={200} color="#f7a1c0" style={{ right: 30, top: -60 }} rotate={20} />
      <Blob size={240} color="#ffd84d" style={{ left: -70, bottom: -110 }} />
      <Sparkle size={30} color="#ffffff" style={{ right: 36, top: 70 }} />
      <span className="badge bold absolute left-4 top-4 z-10">Live preview</span>
      <div className="absolute left-1/2 top-1/2 h-[66%] w-[66%] -translate-x-1/2 -translate-y-1/2">
        <CoachArt config={draft} mood="speaking" size="100%" label={`Preview of ${coachName}`} />
      </div>
    </div>
  );

  const body = (
    <div className="flex flex-col gap-5">
      <Chips
        label="Presentation"
        options={['male', 'female'] as AvatarConfig['gender'][]}
        value={draft.gender}
        onPick={(g) => set({ gender: g, hairStyle: g === draft.gender ? draft.hairStyle : g === 'female' ? 'bun' : 'short' })}
      />
      <Swatches label="Skin tone" colors={AVATAR_OPTIONS.skinColors} value={draft.skinColor} onPick={(c) => set({ skinColor: c })} />
      <Swatches label="Background" colors={AVATAR_OPTIONS.backgroundColors} value={draft.backgroundColor} onPick={(c) => set({ backgroundColor: c })} />
    </div>
  );

  const hair = (
    <div className="flex flex-col gap-5">
      <div>
        <p className="lbl" id="hair-style">
          Hair style
        </p>
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-labelledby="hair-style">
          {HAIR.map((h) => {
            const on = draft.hairStyle === h;
            return (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set({ hairStyle: h })}
                className={`flex flex-col items-center gap-1 rounded-[20px] border-[2.5px] border-outline p-2.5 hover-lift ${on ? 'f-inv' : 'bg-surface'}`}
              >
                <CoachArt config={{ ...draft, hairStyle: h, accessory: 'none' }} mood="idle" size={64} background="#edeafb" label="" />
                <span className="t-cap font-bold">{cap(h)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <Swatches label="Hair colour" colors={AVATAR_OPTIONS.hairColors} value={draft.hairColor} onPick={(c) => set({ hairColor: c })} />
    </div>
  );

  const style = (
    <div className="flex flex-col gap-5">
      <Swatches label="Clothing colour" colors={AVATAR_OPTIONS.clothingColors} value={draft.clothingColor} onPick={(c) => set({ clothingColor: c })} />
      <Chips label="Accessory" options={ACCESSORIES} value={draft.accessory} onPick={(a) => set({ accessory: a })} />
    </div>
  );

  return (
    <AppShell section="profile" hideMobileNav>
      <Page wide className="pb-32 lg:pb-10">
        <BackLink href="#/profile" label="Profile" />
        <h1 className="t-dlg mt-4">Customise your coach</h1>
        <p className="t-b muted mt-1">This is {coachName}, the coach you talk to. Your profile photo is separate and lives in Profile.</p>

        <div className="mt-6 flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
          <div className="flex flex-col gap-5 lg:sticky lg:top-8">
            {preview}
            <div className="card hidden items-center gap-3 lg:flex">
              <span className="tile tile-sm f-sunsoft">
                <Info size={20} aria-hidden="true" />
              </span>
              <p className="t-bs muted">{coachName} appears in every session and reacts to your voice.</p>
            </div>
            <div className="lg:hidden">{nameField}</div>
          </div>
          <div className="flex flex-col gap-5">
            <Tabs
              value={tab}
              onChange={setTab}
              label="Coach options"
              options={[
                { id: 'body', label: 'Body and face' },
                { id: 'hair', label: 'Hair and head' },
                { id: 'style', label: 'Style and extras' },
              ]}
            />
            <div key={tab} className="fade-in">
              {tab === 'body' ? body : tab === 'hair' ? hair : style}
            </div>
            <div className="hidden lg:block">{nameField}</div>
            <div className="hidden gap-3 lg:flex">
              <button type="button" className="btn btn-p btn-lg" onClick={save}>
                <Check size={20} strokeWidth={2.6} aria-hidden="true" /> Save coach
              </button>
              <a href="#/profile" className="btn btn-s btn-lg">
                Cancel
              </a>
            </div>
          </div>
        </div>
      </Page>
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t-[2.5px] border-outline bg-canvas px-4 pb-4 pt-3 lg:hidden">
        <a href="#/profile" className="btn btn-s flex-1">
          Cancel
        </a>
        <button type="button" className="btn btn-p flex-[2]" onClick={save}>
          <Check size={20} strokeWidth={2.6} aria-hidden="true" /> Save coach
        </button>
      </div>
    </AppShell>
  );
};

export default CoachEditor;
