import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

// Durable Objects exportieren
export { GameRoom } from './durable/GameRoom';
export { MatchQueue } from './durable/MatchQueue';
export { VoiceRoom } from './durable/VoiceRoom';

// Typen für Cloudflare Bindings
export interface Env {
  // Durable Objects
  GAME_ROOM: DurableObjectNamespace;
  MATCH_QUEUE: DurableObjectNamespace;
  VOICE_ROOM: DurableObjectNamespace;

  // D1 Database
  DB: D1Database;

  // R2 Storage
  ASSETS: R2Bucket;

  // Environment
  ENVIRONMENT: string;
}

// Hono App erstellen
const app = new Hono<{ Bindings: Env }>();

// Middleware
app.use('*', cors());
app.use('*', logger());

// Health Check
app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: Date.now() });
});

// =============================================================================
// WebSocket Routes
// =============================================================================

// Matchmaking WebSocket
app.get('/ws/match', async (c) => {
  const upgradeHeader = c.req.header('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return c.text('Expected WebSocket', 426);
  }

  // Einzelne globale MatchQueue
  const id = c.env.MATCH_QUEUE.idFromName('global');
  const stub = c.env.MATCH_QUEUE.get(id);

  return stub.fetch(c.req.raw);
});

// Game WebSocket
app.get('/ws/game/:gameId', async (c) => {
  const upgradeHeader = c.req.header('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return c.text('Expected WebSocket', 426);
  }

  const gameId = c.req.param('gameId');
  const id = c.env.GAME_ROOM.idFromName(gameId);
  const stub = c.env.GAME_ROOM.get(id);

  return stub.fetch(c.req.raw);
});

// Voice Chat WebSocket
app.get('/ws/voice/:gameId', async (c) => {
  const upgradeHeader = c.req.header('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return c.text('Expected WebSocket', 426);
  }

  const gameId = c.req.param('gameId');
  const id = c.env.VOICE_ROOM.idFromName(gameId);
  const stub = c.env.VOICE_ROOM.get(id);

  return stub.fetch(c.req.raw);
});

// =============================================================================
// REST API Routes
// =============================================================================

// Guest erstellen
app.post('/api/guest', async (c) => {
  const body = await c.req.json<{ name: string }>();

  if (!body.name || body.name.length < 2 || body.name.length > 20) {
    return c.json({ error: 'Name muss 2-20 Zeichen haben' }, 400);
  }

  const guestId = crypto.randomUUID();
  const avatarIndex = Math.floor(Math.random() * 10);

  // Speichere in D1
  await c.env.DB.prepare(
    'INSERT INTO guests (id, name, avatar_index, created_at) VALUES (?, ?, ?, ?)'
  )
    .bind(guestId, body.name, avatarIndex, Date.now())
    .run();

  return c.json({
    id: guestId,
    name: body.name,
    avatarUrl: `/assets/avatars/avatar-${avatarIndex}.png`,
  });
});

// Assets abrufen
app.get('/assets/*', async (c) => {
  const key = c.req.path.replace('/assets/', '');
  const object = await c.env.ASSETS.get(key);

  if (!object) {
    return c.notFound();
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'public, max-age=86400');

  return new Response(object.body, { headers });
});

// 404 Handler
app.notFound((c) => {
  return c.json({ error: 'Not Found' }, 404);
});

// Error Handler
app.onError((err, c) => {
  console.error('Error:', err);
  return c.json({ error: 'Internal Server Error' }, 500);
});

export default app;
