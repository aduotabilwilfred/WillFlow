import React from 'react';
import {
  Book, Briefcase, Code, Coffee, FileText, Gavel, Globe, Heart, MessageSquare, Mic, Send, Sparkles,
  Stethoscope, User, Video, Wine, Zap, LucideIcon,
} from 'lucide-react';

/** Icons a scenario or resource can show, by the key saved with it. */
const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  globe: Globe,
  wine: Wine,
  zap: Zap,
  book: Book,
  heart: Heart,
  send: Send,
  code: Code,
  gavel: Gavel,
  stethoscope: Stethoscope,
  user: User,
  message: MessageSquare,
  coffee: Coffee,
  mic: Mic,
  video: Video,
  'file-text': FileText,
  sparkles: Sparkles,
};

/** Font Awesome names saved by older versions of the app. */
const LEGACY: Record<string, string> = {
  'fa-briefcase': 'briefcase',
  'fa-language': 'globe',
  'fa-glass-cheers': 'wine',
  'fa-bolt': 'zap',
  'fa-book': 'book',
  'fa-heart': 'heart',
  'fa-plane': 'send',
  'fa-code': 'code',
  'fa-gavel': 'gavel',
  'fa-stethoscope': 'stethoscope',
  'fa-user-tie': 'user',
  'fa-comment-dots': 'message',
  'fa-coffee': 'coffee',
  'fa-play': 'video',
  'fa-newspaper': 'file-text',
  'fa-headphones': 'mic',
};

export const iconKey = (name: string | undefined) => {
  if (!name) return 'sparkles';
  if (ICONS[name]) return name;
  return LEGACY[name] || 'sparkles';
};

export const Icon: React.FC<{ name?: string; size?: number; className?: string }> = ({ name, size = 22, className }) => {
  const Cmp = ICONS[iconKey(name)];
  return <Cmp size={size} strokeWidth={2.2} aria-hidden="true" className={className} />;
};
