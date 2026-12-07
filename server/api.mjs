// Server-side Gemini access. The API key lives only here, never in the browser bundle.
//
//   POST /api/live-token          -> short-lived, single-use token for the Live (voice) API
//   POST /api/gemini/<version>/models/<model>:<method>
//                                 -> forwards generateContent calls to Gemini with the key attached
//
// Used by the Vite dev/preview server (see vite.config.ts) and by server/index.mjs in production.
// NOTE: these endpoints are not yet tied to a signed-in user. Add auth + rate limiting
// once the user database is chosen.
import { GoogleGenAI } from '@google/genai';

const GEMINI_ORIGIN = 'https://generativelanguage.googleapis.com';
const LIVE_MODEL = 'gemini-3.1-flash-live-preview';
const ALLOWED_MODELS = new Set([
  'gemini-3-flash-preview',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-flash-image',
]);
const ALLOWED_METHODS = new Set(['generateContent']);
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const PROXY_PATH = /^\/api\/gemini\/(v1beta|v1alpha|v1)\/models\/([\w.-]+):(\w+)$/;

export function getApiKey(env = process.env) {
  return env.GEMINI_API_KEY || env.API_KEY || '';
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function createLiveToken(apiKey) {
  const ai = new GoogleGenAI({ apiKey });
  const now = Date.now();
  const token = await ai.authTokens.create({
    config: {
      uses: 1,
      expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
      newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
      liveConnectConstraints: { model: LIVE_MODEL },
      httpOptions: { apiVersion: 'v1alpha' },
    },
  });
  return { token: token.name, model: LIVE_MODEL };
}

async function forwardToGemini(req, res, apiKey, version, model, method, search) {
  const body = await readBody(req);
  const upstream = await fetch(`${GEMINI_ORIGIN}/${version}/models/${model}:${method}${search}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body,
  });
  res.statusCode = upstream.status;
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(Buffer.from(await upstream.arrayBuffer()));
}

/**
 * Handles /api/* requests. Returns true if the request was handled.
 */
export async function handleApi(req, res, apiKey = getApiKey()) {
  const url = new URL(req.url || '/', 'http://localhost');
  if (!url.pathname.startsWith('/api/')) return false;

  try {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    if (!apiKey) {
      sendJson(res, 500, { error: 'Server is missing GEMINI_API_KEY.' });
      return true;
    }

    if (url.pathname === '/api/live-token') {
      sendJson(res, 200, await createLiveToken(apiKey));
      return true;
    }

    const match = url.pathname.match(PROXY_PATH);
    if (match) {
      const [, version, model, method] = match;
      if (!ALLOWED_MODELS.has(model) || !ALLOWED_METHODS.has(method)) {
        sendJson(res, 403, { error: `Model or method not allowed: ${model}:${method}` });
        return true;
      }
      // Never let a client-supplied key through; only pass harmless query params.
      const params = new URLSearchParams(url.search);
      params.delete('key');
      const search = params.toString() ? `?${params}` : '';
      await forwardToGemini(req, res, apiKey, version, model, method, search);
      return true;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[api]', err);
    if (!res.headersSent) sendJson(res, err.status || 502, { error: 'Upstream request failed' });
    else res.end();
  }
  return true;
}
