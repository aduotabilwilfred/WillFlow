import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// Plain ESM module shared with the production server (server/index.mjs).
import { handleApi, getApiKey } from './server/api.mjs';

/**
 * Serves /api/* (Gemini proxy + live tokens) from the dev and preview servers,
 * so the API key stays on the server and is never bundled into client code.
 */
const geminiApi = (apiKey: string): Plugin => {
  const middleware = (req: any, res: any, next: () => void) => {
    handleApi(req, res, apiKey).then((handled: boolean) => {
      if (!handled) next();
    }, next);
  };
  return {
    name: 'willflow-gemini-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiKey = getApiKey(process.env) || getApiKey(env);
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react(), geminiApi(apiKey)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
