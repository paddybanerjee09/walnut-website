import { defineConfig, loadEnv } from 'vite';
import { onRequest } from './functions/api/contact.js';

// Exercise the Pages Function locally in both Astro dev and the static preview.
function attachContact(server) {
  server.middlewares.use(async (req, res, next) => {
    if (req.url !== '/api/contact/') return next();
    try {
      // Load only on submission so an edited .env.local works in a running preview.
      const env = loadEnv(server.config.mode, server.config.envDir, 'RESEND_');
      const protocol = req.socket.encrypted ? 'https' : 'http';
      const request = new Request(`${protocol}://${req.headers.host}${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'POST' ? req : undefined,
        duplex: 'half',
      });
      const response = await onRequest({ request, env });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end('{"ok":false}');
    }
  });
}

export const contactAPI = {
  name: 'walnut-contact',
  configureServer: attachContact,
  configurePreviewServer: attachContact,
};

export default defineConfig({
  appType: 'mpa',
  plugins: [contactAPI],
  preview: { port: 4321 },
});
