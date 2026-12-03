import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * In production builds, a strict Content Security Policy goes into index.html: scripts and styles
 * only from this site, and network and images only from this site and the API. (The dev server
 * injects inline scripts for hot reload, so the policy is left out there.) Headers that a meta
 * tag cannot set, such as frame-ancestors, are in public/_headers.
 */
function contentSecurityPolicy(apiUrl: string): Plugin {
  const api = new URL(apiUrl).origin;
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    `img-src 'self' blob: ${api}`,
    `connect-src ${api}`,
    "font-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  return {
    name: 'charge-pk-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiUrl = env.VITE_API_URL || 'http://localhost:4000/v1';
  if (mode === 'production' && !apiUrl.startsWith('https://') && !apiUrl.startsWith('http://localhost')) {
    throw new Error('VITE_API_URL must use https in production builds.');
  }
  return {
    plugins: [react(), contentSecurityPolicy(apiUrl)],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    build: { sourcemap: false, target: 'es2023' },
  };
});
