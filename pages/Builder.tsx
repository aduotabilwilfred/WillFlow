import React, { useState } from 'react';
import { ArrowRight, Check, Info, Loader2, Sparkles, X } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { BackLink } from '../ui/primitives';
import { Icon } from '../ui/Icon';
import { TONES, TONE_NAME, Tone, scenarioTone, toneClass } from '../ui/tones';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { SCENARIO_ICONS, VOICE_OPTIONS } from '../constants';
import { Scenario } from '../types';
import { writePersona } from '../services/personaWriter';

const STARTERS: { label: string; title: string; description: string; persona: string; icon: string; color: Tone }[] = [
  {
    label: 'Landlord chat',
    title: 'Landlord chat',
    description: 'Get a repair fixed without losing your cool.',
    persona: 'You are Mr Hale, a landlord who is polite but dismissive. You avoid committing to dates. Start by saying the heating is “working as intended”.',
    icon: 'user',
    color: 'grape',
  },
  {
    label: 'Pitch to an investor',
    title: 'Investor pitch',
    description: 'Pitch your idea in two minutes and handle tough questions.',
    persona: 'You are Dana, an experienced seed investor who is friendly but sceptical. Ask about the market, traction and why now. Start with: “You have two minutes. What are you building?”',
    icon: 'briefcase',
    color: 'sky',
  },
  {
    label: 'Doctor’s appointment',
    title: 'Doctor’s appointment',
    description: 'Explain your symptoms clearly and ask good questions.',
    persona: 'You are Dr Patel, a busy but caring GP. Ask short follow-up questions and check the patient understands. Start with: “Hello, what brings you in today?”',
    icon: 'stethoscope',
    color: 'mint',
  },
  {
    label: 'Speech at a wedding',
    title: 'Wedding speech',
    description: 'Rehearse a warm, funny toast and keep your nerves steady.',
    persona: 'You are a friendly guest listening to a wedding toast rehearsal. React warmly, laugh at jokes, and afterwards give one kind tip on pacing. Start with: “Go ahead, I’m ready when you are.”',
    icon: 'heart',
    color: 'pink',
  },
];

const looksLikeOpening = (text: string) => /["“”']|start|open|begin|say|greet/i.test(text);

const Builder: React.FC<{ editId?: string }> = ({ editId }) => {
  const { findScenario, saveScenario } = useStore();
  const existing = editId ? findScenario(editId) : undefined;
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [persona, setPersona] = useState(existing?.systemInstruction || '');
  const [voice, setVoice] = useState(existing?.voiceName || 'Kore');
  const [color, setColor] = useState<Tone>(existing ? scenarioTone(existing) : 'grape');
  const [icon, setIcon] = useState(existing?.icon || 'gavel');
  const [idea, setIdea] = useState('');
  const [writing, setWriting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const preview: Scenario = {
    id: 'preview',
    title: title || 'Your scenario',
    description: description || 'A short line about what you will practise.',
    icon,
    color,
    voiceName: voice,
    systemInstruction: persona,
    isCustom: true,
  };

  const errors = {
    title: !title.trim() ? 'Give your scenario a title.' : '',
    description: !description.trim() ? 'Add a short description.' : '',
    persona: persona.trim().length < 20 ? 'Describe who your coach plays, in a sentence or two.' : '',
  };
  const valid = !errors.title && !errors.description && !errors.persona;

  const save = () => {
    setTried(true);
    if (!valid) {
      document.getElementById(errors.title ? 'sc-title' : errors.description ? 'sc-desc' : 'sc-persona')?.focus();
      return;
    }
    saveScenario({
      id: existing?.id || `custom_${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      systemInstruction: persona.trim(),
      voiceName: voice,
      color,
      icon,
      isCustom: true,
    });
    navigate('/practise');
  };

  const write = async () => {
    if (!idea.trim()) return;
    setWriting(true);
    setAiError(null);
    try {
      const draft = await writePersona(idea.trim());
      setTitle(draft.title);
      setDescription(draft.description);
      setPersona(draft.persona);
    } catch {
      setAiError('Your coach could not write that just now. Try again, or write it yourself.');
    } finally {
      setWriting(false);
    }
  };

  const helper = (
    <div className="card f-sunsoft flex flex-col gap-3">
      <p className="flex items-start gap-2 t-hsm">
        <Sparkles size={20} className="mt-0.5 flex-none" aria-hidden="true" /> Need a hand? Describe it in one line
      </p>
      <div className="input">
        <input value={idea} onChange={(e) => setIdea(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && write()} placeholder="A stubborn landlord who won’t fix the heating" aria-label="Describe your scenario in one line" />
      </div>
      <button type="button" className="btn btn-i btn-blk" onClick={write} disabled={writing || !idea.trim()}>
        {writing ? <Loader2 size={18} className="spin" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
        {writing ? 'Writing…' : 'Write the persona for me'}
      </button>
      {aiError && (
        <p className="hint txt-bad" role="alert">
          <X size={16} aria-hidden="true" /> {aiError}
        </p>
      )}
    </div>
  );

  const livePreview = (
    <div>
      <p className="t-label mb-2">Live preview</p>
      <div className={`scn ${toneClass(color)}`} aria-hidden="true">
        <span className="flex items-start justify-between">
          <span className="tile">
            <Icon name={icon} size={24} />
          </span>
          <span className="badge">Custom</span>
        </span>
        <span className="t-hmd block">{preview.title}</span>
        <span className="t-bs muted block">{preview.description}</span>
        <span className="go">
          Start session <ArrowRight size={16} aria-hidden="true" />
        </span>
      </div>
    </div>
  );

  return (
    <AppShell section="practise" hideMobileNav>
      <Page wide className="pb-36 lg:pb-10">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
          <div className="flex flex-col gap-5">
            <div>
              <BackLink href="#/practise" label="Practise" />
              <h1 className="t-dlg mt-4">{existing ? 'Edit your scenario' : 'Create a custom scenario'}</h1>
              <p className="t-b muted mt-1">Design a practice session that fits your life.</p>
            </div>

            <div className="flex flex-col gap-5 lg:hidden">
              {livePreview}
              {helper}
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <label className="lbl" htmlFor="sc-title">
                  Scenario title
                </label>
                <div className={`input ${tried && errors.title ? 'bad' : ''}`}>
                  <input id="sc-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="Salary negotiation" aria-invalid={!!(tried && errors.title)} />
                </div>
                {tried && errors.title && <p className="hint txt-bad"><X size={16} aria-hidden="true" /> {errors.title}</p>}
              </div>
              <div>
                <label className="lbl" htmlFor="sc-desc">
                  Description
                </label>
                <div className={`input ${tried && errors.description ? 'bad' : ''}`}>
                  <input id="sc-desc" value={description} maxLength={140} onChange={(e) => setDescription(e.target.value)} placeholder="Ask for what you are worth." aria-invalid={!!(tried && errors.description)} />
                </div>
                {tried && errors.description && <p className="hint txt-bad"><X size={16} aria-hidden="true" /> {errors.description}</p>}
              </div>
            </div>

            <div>
              <label className="lbl" htmlFor="sc-persona">
                Coach persona
              </label>
              <div className={`input area ${tried && errors.persona ? 'bad' : ''}`}>
                <textarea
                  id="sc-persona"
                  rows={5}
                  maxLength={1500}
                  value={persona}
                  onChange={(e) => setPersona(e.target.value)}
                  placeholder="You are Mr Hale, a landlord who is polite but dismissive. Start by saying the heating is “working as intended”."
                  aria-invalid={!!(tried && errors.persona)}
                  aria-describedby="persona-hint"
                />
              </div>
              <div id="persona-hint">
                {tried && errors.persona ? (
                  <p className="hint txt-bad"><X size={16} aria-hidden="true" /> {errors.persona}</p>
                ) : persona.trim().length >= 20 && !looksLikeOpening(persona) ? (
                  <p className="hint muted"><Info size={16} aria-hidden="true" /> Tip: add a starting line so your coach knows how to open.</p>
                ) : (
                  <p className="t-cap muted mt-1.5">Be specific about the role, the tone and the first line.</p>
                )}
              </div>
            </div>

            <div>
              <p className="lbl" id="voice-lbl">
                Coach voice
              </p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="voice-lbl">
                {VOICE_OPTIONS.map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={voice === v} className={`chip ${voice === v ? 'on' : ''}`} onClick={() => setVoice(v)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <p className="lbl" id="colour-lbl">
                  Tile colour
                </p>
                <div className="flex flex-wrap gap-3" role="radiogroup" aria-labelledby="colour-lbl">
                  {TONES.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={color === t} aria-label={TONE_NAME[t]} className={`sw ${toneClass(t)} ${color === t ? 'on' : ''}`} onClick={() => setColor(t)}>
                      {color === t && <Check size={20} strokeWidth={3} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="lbl" id="icon-lbl">
                  Icon
                </p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="icon-lbl">
                  {SCENARIO_ICONS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={icon === k}
                      aria-label={k}
                      onClick={() => setIcon(k)}
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-outline ${icon === k ? 'f-inv' : 'bg-surface'}`}
                    >
                      <Icon name={k} size={20} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="hidden gap-3 lg:flex">
              <button type="button" className="btn btn-p btn-lg" onClick={save}>
                <Check size={20} strokeWidth={2.6} aria-hidden="true" /> {existing ? 'Save changes' : 'Save scenario'}
              </button>
              <a href="#/practise" className="btn btn-s btn-lg">
                Cancel
              </a>
            </div>
          </div>

          <aside className="hidden flex-col gap-5 lg:flex lg:sticky lg:top-8">
            {livePreview}
            {helper}
            <div className="card flex flex-col gap-3">
              <p className="t-label">Starter ideas</p>
              <div className="flex flex-wrap gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setTitle(s.title);
                      setDescription(s.description);
                      setPersona(s.persona);
                      setIcon(s.icon);
                      setColor(s.color);
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </Page>

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t-[2.5px] border-outline bg-canvas px-4 pb-4 pt-3 lg:hidden">
        <a href="#/practise" className="btn btn-s flex-1">
          Cancel
        </a>
        <button type="button" className="btn btn-p flex-[2]" onClick={save}>
          <Check size={20} strokeWidth={2.6} aria-hidden="true" /> {existing ? 'Save changes' : 'Save scenario'}
        </button>
      </div>
    </AppShell>
  );
};

export default Builder;
