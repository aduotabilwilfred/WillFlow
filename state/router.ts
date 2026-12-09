import { useEffect, useState } from 'react';

/** The current hash path without the leading "#", e.g. "/practise/interview/setup". */
const read = () => {
  const raw = window.location.hash.replace(/^#/, '');
  const path = raw.split('?')[0] || '/';
  return path.startsWith('/') ? path : `/${path}`;
};

export const navigate = (path: string, opts: { replace?: boolean } = {}) => {
  const target = `#${path}`;
  if (opts.replace) {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (window.location.hash !== target) {
    window.location.hash = path;
  }
};

export const goBack = (fallback: string) => {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback);
};

export const useRoute = () => {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const onChange = () => setPath(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
};

/** Matches "/practise/:id/setup" against a path; returns the params or null. */
export const match = (pattern: string, path: string): Record<string, string> | null => {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
};
