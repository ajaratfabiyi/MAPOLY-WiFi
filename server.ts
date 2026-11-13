import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.VITE_API_URL ||
  'https://mapoly-wifi-backend.onrender.com'
).replace(/\/$/, '');

const isProduction = process.env.NODE_ENV === 'production';

function rewriteSetCookie(rawCookie: string, isHttps: boolean): string {
  // Remove backend Domain attribute so the cookie attaches to the portal's own host
  let updated = rawCookie.replace(/;\s*Domain=[^;]*/gi, '');

  // Ensure Path=/ so all routes receive the session cookie
  if (!/;\s*Path=/i.test(updated)) {
    updated += '; Path=/';
  }

  if (isHttps) {
    // Required for HTTPS iframe contexts (e.g. AI Studio preview)
    updated = updated.replace(/;\s*SameSite=[^;]*/gi, '');
    updated += '; SameSite=None';
    if (!/;\s*Secure/i.test(updated)) {
      updated += '; Secure';
    }
  } else {
    // Allow cookies on http://localhost:3000 during local dev
    updated = updated.replace(/;\s*Secure/gi, '');
    updated = updated.replace(/;\s*SameSite=None/gi, '; SameSite=Lax');
  }

  return updated;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Proxy all /api/* requests to https://mapoly-wifi-backend.onrender.com/api/*
  app.use('/api', express.raw({ type: '*/*', limit: '2mb' }), async (req, res) => {
    try {
      const targetUrl = `${BACKEND_URL}${req.originalUrl}`;
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };

      if (typeof req.headers['content-type'] === 'string') {
        headers['Content-Type'] = req.headers['content-type'];
      }
      if (typeof req.headers.cookie === 'string' && req.headers.cookie.length > 0) {
        headers['Cookie'] = req.headers.cookie;
      }

      const method = req.method.toUpperCase();
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const bodyBuffer =
        hasBody && Buffer.isBuffer(req.body) && req.body.length > 0 ? req.body : undefined;

      const upstreamRes = await fetch(targetUrl, {
        method,
        headers,
        body: bodyBuffer ? new Uint8Array(bodyBuffer) : undefined,
        redirect: 'manual',
      });

      const isHttps =
        req.secure ||
        req.headers['x-forwarded-proto'] === 'https' ||
        (req.headers.host || '').includes('run.app');

      // Forward Set-Cookie headers cleanly
      const getSetCookie = (upstreamRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
      const setCookies = typeof getSetCookie === 'function' ? getSetCookie.call(upstreamRes.headers) : [];
      if (setCookies.length > 0) {
        res.setHeader(
          'Set-Cookie',
          setCookies.map((c) => rewriteSetCookie(c, isHttps))
        );
      } else {
        const singleCookie = upstreamRes.headers.get('set-cookie');
        if (singleCookie) {
          res.setHeader('Set-Cookie', rewriteSetCookie(singleCookie, isHttps));
        }
      }

      const contentType = upstreamRes.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      const responseBuffer = Buffer.from(await upstreamRes.arrayBuffer());
      res.status(upstreamRes.status).send(responseBuffer);
    } catch (err) {
      console.error('Backend proxy error:', err);
      res.status(502).json({
        detail: 'Could not reach the MAPOLY WiFi backend server. Please try again in a moment.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAPOLY WiFi portal server listening on http://0.0.0.0:${PORT} -> ${BACKEND_URL}`);
  });
}

startServer();
