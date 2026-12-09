import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { AlertTriangle, Captions, Check, ChevronLeft, ChevronRight, Loader2, Pause, Play, RotateCw, Sparkles, Trophy, X } from 'lucide-react';
import { AppShell, Page } from '../ui/AppShell';
import { BackLink, Blob, Sparkle, Waveform, clock } from '../ui/primitives';
import { CoachArt } from '../ui/Coach';
import { Icon } from '../ui/Icon';
import { resourceTone, toneClass } from '../ui/tones';
import { useStore } from '../state/store';
import { navigate } from '../state/router';
import { Resource as ResourceT } from '../types';

const TYPE_LABEL: Record<ResourceT['type'], string> = { video: 'Video', article: 'Article', podcast: 'Podcast' };
const TONE_HEX: Record<string, string> = { sky: '#6ea8fe', mint: '#8ee0b8', pink: '#f7a1c0', sun: '#ffd84d', grape: '#b08cff', coral: '#f4876a' };

/** Script lines: "Alex: …" turns for podcasts, sentences for video narration. */
const scriptLines = (r: ResourceT) => {
  const text = (r.content?.text || '').trim();
  if (!text) return [];
  if (r.type === 'podcast') {
    return text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = l.match(/^\**\s*(Alex|Sam)\s*\**\s*:\s*(.*)$/i);
        return { speaker: m ? m[1] : '', text: m ? m[2] : l };
      });
  }
  return (text.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || [text]).map((s) => ({ speaker: '', text: s.trim() })).filter((l) => l.text);
};

/** Static waveform shape (the audio is TTS, so a pleasant fixed contour is honest enough for a seek bar). */
const usePeaks = (url?: string) => {
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((audio) => {
        const data = audio.getChannelData(0);
        const n = 60;
        const size = Math.floor(data.length / n) || 1;
        const out = Array.from({ length: n }, (_, i) => {
          let m = 0;
          for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 32) m = Math.max(m, Math.abs(data[j]));
          return m;
        });
        const top = Math.max(...out, 0.01);
        if (live) setPeaks(out.map((v) => 0.15 + (v / top) * 0.85));
      })
      .catch(() => {})
      .finally(() => ctx.close().catch(() => {}));
    return () => {
      live = false;
    };
  }, [url]);
  return peaks;
};

const ResourcePage: React.FC<{ id: string }> = ({ id }) => {
  const { resources, completedResources, loadResource, completeResource, avatar } = useStore();
  const resource = resources.find((r) => r.id === id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const done = completedResources.includes(id);

  const load = () => {
    setLoading(true);
    setError(false);
    loadResource(id)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!resource) return;
    const needs = !resource.content || (resource.type !== 'article' && !resource.content.audioUrl && resource.content.text);
    if (needs && !loading) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource?.id, !!resource]);

  const lines = useMemo(() => (resource ? scriptLines(resource) : []), [resource]);
  const peaks = usePeaks(resource?.content?.audioUrl);

  // Each line's share of the audio, by its length in characters.
  const active = useMemo(() => {
    if (!duration || !lines.length || (!playing && time === 0)) return -1;
    const total = lines.reduce((a, l) => a + l.text.length, 0);
    let acc = 0;
    for (let i = 0; i < lines.length; i++) {
      acc += lines[i].text.length;
      if ((acc / total) * duration >= time) return i;
    }
    return lines.length - 1;
  }, [time, duration, lines, playing]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    if (el && listRef.current) listRef.current.scrollTo({ top: el.offsetTop - 30, behavior: 'smooth' });
  }, [active]);

  if (!resource) {
    return (
      <AppShell section="home">
        <Page>
          <BackLink href="#/home" label="Home" />
          <h1 className="t-dlg mt-4">Resource not found</h1>
          <p className="t-b muted mt-2">Daily resources refresh every day. Pick one from Home.</p>
        </Page>
      </AppShell>
    );
  }

  const tone = resourceTone(resource.imageColor);
  const audioUrl = resource.content?.audioUrl;
  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };
  const skip = (d: number) => {
    if (audioRef.current) audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + d));
  };

  const meta = `${TYPE_LABEL[resource.type]} · ${resource.category}`;

  const media = (
    <div className={`relative overflow-hidden rounded-b-[32px] border-b-[2.5px] border-outline px-4 pb-6 pt-4 lg:rounded-[32px] lg:border-[2.5px] lg:p-0 ${toneClass(tone)}`}>
      <Blob size={240} color="#ffd84d" style={{ left: -60, bottom: -110 }} />
      <Blob size={160} color={tone === 'pink' ? '#ffd84d' : '#f7a1c0'} style={{ right: -90, top: 20 }} />
      <Sparkle size={30} color="#ffffff" style={{ left: 40, top: 70 }} />
      <Sparkle size={26} style={{ right: 70, top: 40 }} delay=".6s" />
      <div className="relative flex items-start justify-between lg:absolute lg:inset-x-4 lg:top-4 lg:z-10">
        <span className="badge bold">
          <Icon name={resource.icon} size={14} /> {meta}
        </span>
        {resource.isGenerated && (
          <span className="badge bold hidden lg:inline-flex">
            <Sparkles size={12} aria-hidden="true" /> AI generated
          </span>
        )}
        <a href="#/home" className="btn btn-s btn-icon lg:hidden" aria-label="Close">
          <X size={22} strokeWidth={2.4} aria-hidden="true" />
        </a>
      </div>
      <div className="relative mx-auto mt-2 flex justify-center lg:my-4 lg:h-[310px] lg:items-center">
        {resource.content?.imageUrl ? (
          <img src={resource.content.imageUrl} alt="" className="h-[150px] w-[150px] rounded-[36px] border-[3px] border-outline object-cover lg:h-[290px] lg:w-[290px] lg:rounded-[56px]" />
        ) : (
          <div className={`h-[150px] w-[150px] lg:h-[300px] lg:w-[300px] ${playing ? 'bob' : ''}`}>
            <CoachArt config={avatar} mood={playing ? 'speaking' : 'idle'} size="100%" shape="squircle" background={tone === 'pink' ? '#ffd84d' : TONE_HEX[tone === 'mint' ? 'sky' : 'sun']} label="" />
          </div>
        )}
      </div>
      <div className="relative mt-3 text-center lg:hidden">
        <h1 className="t-hlg">{resource.title}</h1>
        <p className="t-bs muted mt-1">
          {resource.type === 'podcast' ? 'Two hosts' : resource.type === 'video' ? 'Your coach' : 'Article'} · {resource.duration}
          {resource.isGenerated ? ' · AI generated' : ''}
        </p>
      </div>
    </div>
  );

  const player = audioUrl ? (
    <div className="card flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
        }}
      />
      <button type="button" className="btn btn-p btn-icon hidden lg:inline-flex" style={{ width: 64, height: 64 }} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause size={26} fill="currentColor" aria-hidden="true" /> : <Play size={26} fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="flex-1 min-w-0">
        <Waveform peaks={peaks} played={duration ? time / duration : 0} height={48} label={`Seek in ${resource.title}`} onSeek={(f) => audioRef.current && duration && (audioRef.current.currentTime = f * duration)} />
        <div className="mt-1 flex justify-between t-cap muted">
          <span>{clock(time)}</span>
          <span>{clock(duration)}</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 lg:hidden">
        <button type="button" className="btn btn-s btn-icon" onClick={() => skip(-10)} aria-label="Back 10 seconds">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-p btn-icon" style={{ width: 64, height: 64 }} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={26} fill="currentColor" aria-hidden="true" /> : <Play size={26} fill="currentColor" aria-hidden="true" />}
        </button>
        <button type="button" className="btn btn-s btn-icon" onClick={() => skip(10)} aria-label="Forward 10 seconds">
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
      <button type="button" className={`btn btn-sm hidden lg:inline-flex ${captions ? 'btn-i' : 'btn-s'}`} onClick={() => setCaptions((c) => !c)} aria-pressed={captions}>
        <Captions size={18} aria-hidden="true" /> Captions
      </button>
    </div>
  ) : null;

  const status = loading ? (
    <div className="card flex flex-col gap-3" role="status">
      <p className="flex items-center gap-2 t-label">
        <Loader2 size={18} className="spin" aria-hidden="true" /> {resource.type === 'article' ? 'Writing your article…' : resource.type === 'podcast' ? 'Recording your podcast…' : 'Preparing your video lesson…'}
      </p>
      <span className="skel w-3/4" />
      <span className="skel w-1/2" />
      <span className="skel w-2/3" />
    </div>
  ) : error ? (
    <div className="banner f-bad" role="alert">
      <AlertTriangle size={20} className="flex-none" aria-hidden="true" />
      <span className="flex-1">
        <b>This resource could not load.</b> Check your connection and try again.
      </span>
      <button type="button" className="btn btn-s btn-sm" onClick={load}>
        <RotateCw size={16} aria-hidden="true" /> Retry
      </button>
    </div>
  ) : null;

  const transcript =
    resource.type !== 'article' && lines.length > 0 && captions ? (
      <section className="flex flex-col gap-3" aria-labelledby="tr-title">
        <div className="flex items-center justify-between">
          <h2 id="tr-title" className="t-hmd lg:t-hsm">
            Transcript
          </h2>
          <span className="badge f-sunsoft">
            <Captions size={12} aria-hidden="true" /> Synced
          </span>
        </div>
        <div ref={listRef} className="relative flex max-h-[360px] flex-col gap-3 overflow-y-auto rounded-[24px] border-[2.5px] border-outline well p-3">
          {lines.map((l, i) => {
            const me = resource.type === 'podcast' && l.speaker.toLowerCase() === 'sam';
            return (
              <div key={i} data-active={i === active} className={`bub ${me ? 'me' : 'ai'}`} style={i === active ? { outline: '3px solid var(--focus)', outlineOffset: 3 } : undefined}>
                {l.speaker && <b className="mr-1">{l.speaker}:</b>}
                {l.text}
              </div>
            );
          })}
        </div>
      </section>
    ) : null;

  const article =
    resource.type === 'article' && resource.content?.text ? (
      <article className="card prose-wf t-b">
        <ReactMarkdown>{resource.content.text}</ReactMarkdown>
      </article>
    ) : null;

  const reward = (
    <div className="card f-sunsoft flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="tile f-sun">
          <Trophy size={22} aria-hidden="true" />
        </span>
        <div>
          <p className="t-label">Completion reward</p>
          <p className="t-hmd txt-sun">+{resource.xp} XP</p>
        </div>
      </div>
      <button type="button" className="btn btn-p btn-blk" disabled={done || loading} onClick={() => completeResource(id)}>
        <Check size={20} strokeWidth={2.6} aria-hidden="true" /> {done ? 'Completed today' : 'Complete resource'}
      </button>
    </div>
  );

  return (
    <AppShell section="home" hideMobileNav>
      <Page wide className="pb-32 lg:pb-10 -mt-5 lg:mt-0">
        <div className="mb-4 hidden items-center justify-between lg:flex">
          <BackLink href="#/home" label="Home" />
          <button type="button" className="btn btn-s btn-icon" onClick={() => navigate('/home')} aria-label="Close">
            <X size={22} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
          <div className="-mx-4 flex flex-col gap-5 lg:mx-0">
            {media}
            <div className="flex flex-col gap-5 px-4 lg:px-0">
              {status}
              {player}
              <div className="hidden lg:block">
                <h1 className="t-dlg">{resource.title}</h1>
                {resource.description && <p className="t-b muted mt-2">{resource.description}</p>}
              </div>
              {resource.description && <p className="t-b muted lg:hidden">{resource.description}</p>}
              {article}
              <div className="lg:hidden">{transcript}</div>
            </div>
          </div>
          <aside className="hidden flex-col gap-5 lg:flex lg:sticky lg:top-8">
            {transcript}
            {reward}
          </aside>
        </div>
      </Page>
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t-[2.5px] border-outline bg-canvas px-4 pb-4 pt-3 lg:hidden">
        <Trophy size={22} aria-hidden="true" />
        <div className="flex-1">
          <p className="t-label">Completion reward</p>
          <p className="t-label txt-sun">+{resource.xp} XP</p>
        </div>
        <button type="button" className="btn btn-p" disabled={done || loading} onClick={() => completeResource(id)}>
          <Check size={20} strokeWidth={2.6} aria-hidden="true" /> {done ? 'Completed' : 'Complete resource'}
        </button>
      </div>
    </AppShell>
  );
};

export default ResourcePage;
