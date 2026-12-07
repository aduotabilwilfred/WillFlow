import { GoogleGenAI } from '@google/genai';

/**
 * Browser-side Gemini clients. The real API key never reaches the browser:
 *  - generateContent calls go through our own server at /api/gemini, which adds the key.
 *  - Live (voice) sessions use a short-lived, single-use token from /api/live-token.
 */

// The SDK insists on a non-empty key in the browser; the server ignores this value.
const PROXY_PLACEHOLDER_KEY = 'server-proxy';

let proxied: GoogleGenAI | null = null;

export const getGenAI = (): GoogleGenAI => {
  if (!proxied) {
    proxied = new GoogleGenAI({
      apiKey: PROXY_PLACEHOLDER_KEY,
      httpOptions: { baseUrl: `${window.location.origin}/api/gemini` },
    });
  }
  return proxied;
};

export const createLiveGenAI = async (): Promise<{ ai: GoogleGenAI; model: string }> => {
  const response = await fetch('/api/live-token', { method: 'POST' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.token) {
    throw new Error(data.error || `Could not start a voice session (HTTP ${response.status}).`);
  }
  return {
    ai: new GoogleGenAI({ apiKey: data.token, httpOptions: { apiVersion: 'v1alpha' } }),
    model: data.model,
  };
};
