import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

interface RoomPlayer {
  ws: WebSocket;
  name: string;
  heroId: string;
  team: 'blue' | 'red';
}

interface DuelRoom {
  id: string;
  salt: string;
  passHash: Buffer;
  host: RoomPlayer;
  guest: RoomPlayer | null;
  started: boolean;
  createdAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOM_ID_RE = /^\d{8}$/;
const PASSWORD_RE = /^\d{4}$/;
const VALID_HEROES = new Set(['ranger', 'titan', 'vex', 'luna', 'bolt', 'drake']);

const rooms = new Map<string, DuelRoom>();

function hashPassword(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 32);
}

function verifyPassword(password: string, room: DuelRoom): boolean {
  const attempt = hashPassword(password, room.salt);
  if (attempt.length !== room.passHash.length) return false;
  return crypto.timingSafeEqual(attempt, room.passHash);
}

function safeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 16);
  return cleaned || fallback;
}

function safeHero(raw: unknown): string {
  return typeof raw === 'string' && VALID_HEROES.has(raw) ? raw : 'ranger';
}

function sendJson(ws: WebSocket | null | undefined, payload: Record<string, unknown>): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore closed socket write
  }
}

function broadcastRoomState(room: DuelRoom): void {
  const payload = {
    type: 'room:update',
    roomId: room.id,
    started: room.started,
    host: { name: room.host.name, heroId: room.host.heroId, team: 'blue' },
    guest: room.guest ? { name: room.guest.name, heroId: room.guest.heroId, team: 'red' } : null,
  };
  sendJson(room.host.ws, payload);
  sendJson(room.guest?.ws, payload);
}

function cleanupSocket(ws: WebSocket): void {
  for (const [roomId, room] of rooms.entries()) {
    if (room.host.ws === ws) {
      sendJson(room.guest?.ws, { type: 'room:closed', reason: 'Host left the room.' });
      rooms.delete(roomId);
      return;
    }
    if (room.guest && room.guest.ws === ws) {
      room.guest = null;
      room.started = false;
      sendJson(room.host.ws, { type: 'peer:left', reason: 'Opponent disconnected.' });
      broadcastRoomState(room);
      return;
    }
  }
}

// Prune abandoned rooms older than 2 hours
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [id, room] of rooms.entries()) {
    if (room.createdAt < cutoff) rooms.delete(id);
  }
}, 10 * 60 * 1000).unref();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

  wss.on('connection', (ws) => {
    let currentRoomId: string | null = null;
    let role: 'host' | 'guest' | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type || '');

      if (type === 'room:host') {
        const roomId = String(msg.roomId || '').trim();
        const password = String(msg.password || '').trim();
        if (!ROOM_ID_RE.test(roomId)) {
          sendJson(ws, { type: 'room:error', message: 'Room ID must be exactly 8 digits.' });
          return;
        }
        if (!PASSWORD_RE.test(password)) {
          sendJson(ws, { type: 'room:error', message: 'Password must be exactly 4 digits.' });
          return;
        }
        if (rooms.has(roomId)) {
          sendJson(ws, { type: 'room:error', message: 'Room ID already in use. Pick another 8 digits.' });
          return;
        }
        cleanupSocket(ws);
        const salt = crypto.randomBytes(16).toString('hex');
        const room: DuelRoom = {
          id: roomId,
          salt,
          passHash: hashPassword(password, salt),
          host: {
            ws,
            name: safeName(msg.name, 'HOST'),
            heroId: safeHero(msg.heroId),
            team: 'blue',
          },
          guest: null,
          started: false,
          createdAt: Date.now(),
        };
        rooms.set(roomId, room);
        currentRoomId = roomId;
        role = 'host';
        sendJson(ws, { type: 'room:hosted', roomId, team: 'blue' });
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:join') {
        const roomId = String(msg.roomId || '').trim();
        const password = String(msg.password || '').trim();
        if (!ROOM_ID_RE.test(roomId) || !PASSWORD_RE.test(password)) {
          sendJson(ws, { type: 'room:error', message: 'Enter an 8-digit Room ID and 4-digit Password.' });
          return;
        }
        const room = rooms.get(roomId);
        if (!room || !verifyPassword(password, room)) {
          sendJson(ws, { type: 'room:error', message: 'Wrong Room ID or Password.' });
          return;
        }
        if (room.guest && room.guest.ws !== ws) {
          sendJson(ws, { type: 'room:error', message: 'Room is already full (1v1).' });
          return;
        }
        if (room.started) {
          sendJson(ws, { type: 'room:error', message: 'Match already in progress.' });
          return;
        }
        cleanupSocket(ws);
        room.guest = {
          ws,
          name: safeName(msg.name, 'CHALLENGER'),
          heroId: safeHero(msg.heroId),
          team: 'red',
        };
        currentRoomId = roomId;
        role = 'guest';
        sendJson(ws, { type: 'room:joined', roomId, team: 'red' });
        broadcastRoomState(room);
        return;
      }

      if (!currentRoomId || !role) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const peer = role === 'host' ? room.guest?.ws : room.host.ws;

      if (type === 'room:hero') {
        const heroId = safeHero(msg.heroId);
        if (role === 'host') room.host.heroId = heroId;
        else if (room.guest) room.guest.heroId = heroId;
        broadcastRoomState(room);
        return;
      }

      if (type === 'match:start') {
        if (role !== 'host') return;
        if (!room.guest) {
          sendJson(ws, { type: 'room:error', message: 'Wait for your opponent to join first.' });
          return;
        }
        room.started = true;
        const startPayload = {
          type: 'match:countdown',
          seconds: 3,
          startAt: Date.now() + 3000,
          hostHero: room.host.heroId,
          guestHero: room.guest.heroId,
          hostName: room.host.name,
          guestName: room.guest.name,
        };
        sendJson(room.host.ws, startPayload);
        sendJson(room.guest.ws, startPayload);
        return;
      }

      if (type === 'room:leave') {
        cleanupSocket(ws);
        currentRoomId = null;
        role = null;
        return;
      }

      // Live real-time 1v1 combat relay (isolated to room peer only)
      if (type === 'duel:state' || type === 'duel:shot' || type === 'duel:hit' || type === 'duel:died') {
        sendJson(peer, msg);
      }
    });

    ws.on('close', () => cleanupSocket(ws));
    ws.on('error', () => cleanupSocket(ws));
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FRAGGO server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
