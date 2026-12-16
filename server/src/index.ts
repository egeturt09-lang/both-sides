import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { stream } from 'hono/streaming';

import { mockDebate } from './mock.js';
import { MODELS } from './models.js';
import type { DebateEvent, DebateRequest } from './types.js';
import { validateDebateRequest } from './validate.js';

const app = new Hono();

// Lets the web app (served from a different port in development) call us.
app.use('/api/*', cors({ origin: process.env.CORS_ORIGIN ?? '*' }));

app.get('/api/health', (c) => c.json({ ok: true }));

app.get('/api/models', (c) => c.json({ models: MODELS }));

app.post('/api/debate', async (c) => {
  const body = await c.req.json().catch(() => null);
  const error = validateDebateRequest(body);
  if (error) return c.json({ error }, 400);
  const req = body as DebateRequest;

  // Newline-delimited JSON: one DebateEvent per line, flushed as it happens.
  c.header('Content-Type', 'application/x-ndjson; charset=utf-8');
  c.header('Cache-Control', 'no-cache');
  return stream(c, async (s) => {
    const controller = new AbortController();
    s.onAbort(() => controller.abort());
    const send = (event: DebateEvent) => s.write(JSON.stringify(event) + '\n');
    try {
      for await (const event of mockDebate(req, controller.signal)) {
        await send(event);
      }
    } catch (err) {
      console.error(err);
      await send({ type: 'error', message: 'The debate stopped unexpectedly.' });
    }
  });
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => {
  console.log(`Both Sides server listening on http://localhost:${port}`);
});
