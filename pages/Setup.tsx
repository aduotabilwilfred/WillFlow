import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Info, Lightbulb, MessageSquare, Mic, Play, Sparkles, Zap } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { BackLink } from '../ui/primitives';
import { Icon } from '../ui/Icon';
import { scenarioTone, toneClass } from '../ui/tones';
import { useStore } from '../state/store';
import { AudioQuality, DifficultyLevel, LanguageConfig, Scenario, SessionSettings, SpeedLevel } from '../types';
import { DEFAULT_SESSION_SETTINGS, DIFFICULTY_OPTIONS, LANGUAGES, SPEED_OPTIONS, VOICE_METADATA } from '../constants';
import { useMicLevel } from '../ui/useMic';
import { MicBars, MicStatusBadge } from '../ui/MicMeter';
import { PreviewButton, useVoicePreview } from './Onboarding';
import { capitalise } from '../ui/format';

const langValue = (l: LanguageConfig) => l.promptName || l.name;
const DIFF_ICON: Record<string, React.ElementType> = { beginner: Lightbulb, intermediate: MessageSquare, advanced: Zap };

/** Whether the browser already has microphone permission, without prompting. */
const useMicPermission = () => {
  const [state, setState] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  useEffect(() => {
    let status: PermissionStatus | null = null;
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((s) => {
        status = s;
        setState(s.state as any);
        s.onchange = () => setState(s.state as any);
      })
      .catch(() => setState('unknown'));
    return () => {
      if (status) status.onchange = null;
    };
  }, []);
  return state;
};

const LanguageCard: React.FC<{ lang: LanguageConfig; on: boolean; onPick: () => void }> = ({ lang, on, onPick }) => {
  const rtl = lang.locale === 'ar';
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`relative flex flex-col rounded-[24px] border-[2.5px] border-outline p-4 text-left hover-lift ${on ? 'f-sun' : 'bg-surface'}`}
    >
      {on && (
        <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg f-inv" aria-hidden="true">
          <Check size={16} strokeWidth={3} />
        </span>
      )}
      <span lang={lang.locale} dir={rtl ? 'rtl' : undefined} className={`t-hlg block ${rtl ? 'text-right' : ''}`} style={{ fontWeight: 800 }}>
        {lang.greeting}
      </span>
      <span className="t-label mt-2 block">{lang.promptName || lang.name}</span>
      <span lang={lang.locale} dir={rtl ? 'rtl' : undefined} className={`t-cap muted block mt-0.5 ${rtl ? 'text-right' : ''}`}>
        {lang.nativeName}
      </span>
    </button>
  );
};

const Summary: React.FC<{ scenario: Scenario; settings: SessionSettings; onStart: () => void }> = ({ scenario, settings, onStart }) => {
  const mic = useMicLevel();
  const perm = useMicPermission();
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (mic.level > 0.18) setHeard(true);
  }, [mic.level]);
  const rows: [string, string][] = [
    ['Language', settings.language],
    ['Voice', settings.voiceName],
    ['Difficulty', capitalise(settings.difficulty)],
    ['Speed', SPEED_OPTIONS.find((s) => s.id === settings.speed)?.label || 'Normal'],
    ['Recording', settings.audioQuality === 'studio' ? 'Studio' : 'Standard'],
  ];
  return (
    <div className="card card-lg flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className={`tile tile-lg ${toneClass(scenarioTone(scenario))}`}>
          <Icon name={scenario.icon} size={30} />
        </span>
        <div className="min-w-0">
          <p className="t-hmd">{scenario.title}</p>
          <p className="t-bs muted">Your session</p>
        </div>
      </div>
      <dl className="flex flex-col gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="t-bs muted">{k}</dt>
            <dd className="t-label text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="divider" />
      <div className="flex items-center justify-between gap-2">
        <span className="t-label">Microphone</span>
        {perm === 'granted' && mic.state === 'idle' ? (
          <span className="badge f-ok">
            <Check size={14} strokeWidth={2.6} aria-hidden="true" /> Ready
          </span>
        ) : (
          <MicStatusBadge state={mic.state} heard={heard} />
        )}
      </div>
      {mic.state === 'on' ? (
        <MicBars level={mic.level} count={16} />
      ) : (
        <button type="button" className="btn btn-s btn-sm" onClick={mic.start}>
          <Mic size={18} aria-hidden="true" /> Test my mic
        </button>
      )}
      <button
        type="button"
        className="btn btn-p btn-lg btn-blk"
        onClick={() => {
          mic.stop();
          onStart();
        }}
      >
        <Play size={20} fill="currentColor" aria-hidden="true" /> Start practice
      </button>
      <p className="t-cap muted text-center">Your choices are saved for next time.</p>
    </div>
  );
};

const Setup: React.FC<{ scenarioId: string }> = ({ scenarioId }) => {
  const { findScenario, prefs, startSession } = useStore();
  const scenario = findScenario(scenarioId);
  const perm = useMicPermission();
  const preview = useVoicePreview();
  const last = prefs.lastSettings;
  const [settings, setSettings] = useState<SessionSettings>(() => ({
    ...DEFAULT_SESSION_SETTINGS,
    ...(last || {}),
    voiceName: scenario?.isCustom ? scenario.voiceName : last?.voiceName || scenario?.voiceName || DEFAULT_SESSION_SETTINGS.voiceName,
    customSystemInstruction: '',
  }));
  const [gender, setGender] = useState<'All' | 'Male' | 'Female'>('All');
  const [more, setMore] = useState(false);

  if (!scenario) {
    return (
      <AppShell section="practise">
        <Page>
          <BackLink href="#/practise" label="Practise" />
          <h1 className="t-dlg mt-4">Scenario not found</h1>
          <p className="t-b muted mt-2">It may have been deleted. Pick another one from the library.</p>
          <a className="btn btn-p mt-5" href="#/practise">
            Back to Practise
          </a>
        </Page>
      </AppShell>
    );
  }

  const isLanguage = scenario.id === 'language_tutor' || scenario.id.startsWith('language_');
  const set = (patch: Partial<SessionSettings>) => setSettings((s) => ({ ...s, ...patch }));
  const voices = Object.entries(VOICE_METADATA).filter(([, m]) => gender === 'All' || m.gender === gender);
  const start = () => startSession(scenario, { ...settings, customSystemInstruction: settings.customSystemInstruction?.trim() || undefined });

  return (
    <AppShell section="practise" hideMobileNav>
      <Page wide className="pb-40 lg:pb-10">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
          <div className="flex flex-col gap-8">
            <div>
              <BackLink href="#/practise" label="Practise" />
              <div className="mt-4 hidden lg:block">
                <h1 className="t-dlg">Set up your session</h1>
                <p className="t-b muted mt-1">Smart defaults are on. Change anything you like.</p>
              </div>
              <div className="mt-5 flex items-center gap-3 lg:hidden">
                <span className={`tile tile-lg ${toneClass(scenarioTone(scenario))}`}>
                  <Icon name={scenario.icon} size={30} />
                </span>
                <div>
                  <h1 className="t-hlg">{scenario.title}</h1>
                  <p className="t-bs muted">Set up your session.</p>
                </div>
              </div>
            </div>

            <section aria-labelledby="lang-title">
              <h2 id="lang-title" className="t-hmd lg:t-hlg">
                {isLanguage ? 'Language to practise' : 'Language'}
              </h2>
              {!isLanguage && <p className="t-bs muted mt-1">Your coach will speak with you in this language.</p>}
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-labelledby="lang-title">
                {LANGUAGES.map((l) => (
                  <LanguageCard key={l.id} lang={l} on={settings.language === langValue(l)} onPick={() => set({ language: langValue(l) })} />
                ))}
              </div>
            </section>

            <section aria-labelledby="voice-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="voice-title" className="t-hmd lg:t-hlg">
                  Coach’s voice
                </h2>
                <div className="flex gap-2" role="group" aria-label="Filter voices">
                  {(['All', 'Male', 'Female'] as const).map((g) => (
                    <button key={g} type="button" className={`chip ${gender === g ? 'on' : ''}`} aria-pressed={gender === g} onClick={() => setGender(g)}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3" role="radiogroup" aria-labelledby="voice-title">
                {voices.map(([name, meta]) => {
                  const on = settings.voiceName === name;
                  return (
                    <div
                      key={name}
                      className={`flex items-center gap-2 rounded-[20px] border-[2.5px] border-outline py-2.5 pl-4 pr-2.5 ${on ? 'f-inv' : 'bg-surface'}`}
                    >
                      <button type="button" role="radio" aria-checked={on} onClick={() => set({ voiceName: name })} className="flex-1 min-w-0 text-left">
                        <span className="t-label block">{name}</span>
                        <span className="t-cap block" style={{ opacity: 0.8 }}>
                          {meta.style}
                        </span>
                      </button>
                      <span className={on ? '[&_.btn]:!bg-[var(--accent)] [&_.btn]:!text-[#1a1a2e]' : ''}>
                        <PreviewButton voice={name} preview={preview} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="diff-title">
              <h2 id="diff-title" className="t-hmd lg:t-hlg">
                Difficulty
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3" role="radiogroup" aria-labelledby="diff-title">
                {DIFFICULTY_OPTIONS.map((d) => {
                  const on = settings.difficulty === d.id;
                  const I = DIFF_ICON[d.id];
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set({ difficulty: d.id as DifficultyLevel })}
                      className={`flex items-center gap-3 rounded-[20px] border-[2.5px] border-outline p-4 text-left hover-lift ${on ? 'f-inv' : 'bg-surface'}`}
                    >
                      <span className="tile tile-sm f-sun">
                        <I size={20} strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="t-label block">{d.label}</span>
                        <span className="t-bs block" style={{ opacity: 0.85 }}>
                          {d.description}
                        </span>
                      </span>
                      {on && <Check size={20} strokeWidth={2.6} className="flex-none" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[24px] border-[2.5px] border-outline well">
              <button type="button" className="flex w-full items-center justify-between gap-3 p-4 text-left lg:p-5" aria-expanded={more} aria-controls="more-options" onClick={() => setMore((m) => !m)}>
                <span>
                  <span className="t-hmd block">More options</span>
                  {!more && (
                    <span className="t-bs muted block">
                      {settings.audioQuality === 'studio' ? 'Studio' : 'Standard'} recording · {settings.customSystemInstruction?.trim() ? 'focus note added' : 'no focus note'}
                    </span>
                  )}
                </span>
                {more ? <ChevronUp size={22} aria-hidden="true" /> : <ChevronDown size={22} aria-hidden="true" />}
              </button>
              {more && (
                <div id="more-options" className="flex flex-col gap-5 px-4 pb-5 lg:px-5 fade-in">
                  <div>
                    <p className="lbl">Recording profile</p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Recording profile">
                      {(['standard', 'studio'] as AudioQuality[]).map((q) => (
                        <button key={q} type="button" role="radio" aria-checked={settings.audioQuality === q} className={`chip ${settings.audioQuality === q ? 'on' : ''}`} onClick={() => set({ audioQuality: q })}>
                          {q === 'studio' && <Sparkles size={16} aria-hidden="true" />}
                          {q === 'studio' ? 'Studio quality' : 'Standard'}
                        </button>
                      ))}
                    </div>
                    <p className="t-cap muted mt-2">Studio applies noise reduction and levelling to your download.</p>
                  </div>
                  <div>
                    <label className="lbl" htmlFor="focus">
                      Coach focus (optional)
                    </label>
                    <div className="input area">
                      <textarea
                        id="focus"
                        rows={2}
                        maxLength={400}
                        value={settings.customSystemInstruction || ''}
                        onChange={(e) => set({ customSystemInstruction: e.target.value })}
                        placeholder="e.g. Focus on business vocabulary, or be stricter about my pronunciation"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="lbl">Speech speed</p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Speech speed">
                      {SPEED_OPTIONS.map((s) => (
                        <button key={s.id} type="button" role="radio" aria-checked={settings.speed === s.id} className={`chip ${settings.speed === s.id ? 'on' : ''}`} onClick={() => set({ speed: s.id as SpeedLevel })}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <div className={`banner lg:hidden ${perm === 'denied' ? 'f-bad' : perm === 'granted' ? 'f-ok' : 'f-sunsoft'}`}>
              {perm === 'granted' ? <Check size={20} className="flex-none" aria-hidden="true" /> : <Info size={20} className="flex-none" aria-hidden="true" />}
              <span>
                {perm === 'granted' ? (
                  <>
                    <b>Microphone ready.</b> Your coach will hear you as soon as you start.
                  </>
                ) : perm === 'denied' ? (
                  <>
                    <b>Microphone blocked.</b> Allow it from your browser’s address bar before you start.
                  </>
                ) : (
                  <>
                    <b>Microphone needed.</b> We will ask you to allow it when the session starts.
                  </>
                )}
              </span>
            </div>
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-8">
            <Summary scenario={scenario} settings={settings} onStart={start} />
          </aside>
        </div>
      </Page>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-outline bg-canvas px-4 pb-4 pt-3 lg:hidden">
        <button type="button" className="btn btn-p btn-lg btn-blk" onClick={start}>
          <Play size={20} fill="currentColor" aria-hidden="true" /> Start practice
        </button>
        <p className="t-cap muted mt-2 text-center">Your choices are saved for next time.</p>
      </div>
    </AppShell>
  );
};

export default Setup;
