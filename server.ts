import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// 10 minutes idle room TTL
const ROOM_TTL_MS = 10 * 60 * 1000;
const ROOM_ID_RE = /^\d{8}$/;
const PASSWORD_RE = /^\d{4}$/;

interface PlayerSlot {
  playerId: string;
  token: string;
  name: string;
  heroId: string;
  ready: boolean;
  connected: boolean;
  lastSeenMs: number;
  lastDeathAtMs: number;
  ws: WebSocket | null;
}

interface RoomRecord {
  roomId: string;
  password: string;
  status: 'WAITING' | 'IN_MATCH' | 'CLOSED';
  createdAtMs: number;
  expiresAtMs: number;
  host: PlayerSlot;
  guest: PlayerSlot | null;
  blueKills: number;
  redKills: number;
  matchSeed: number;
  startedAtMs: number | null;
}

export interface PublicRoomSnapshot {
  roomId: string;
  status: 'WAITING' | 'IN_MATCH' | 'CLOSED';
  createdAtMs: number;
  expiresAtMs: number;
  host: {
    playerId: string;
    name: string;
    heroId: string;
    connected: boolean;
  };
  guest: {
    playerId: string;
    name: string;
    heroId: string;
    ready: boolean;
    connected: boolean;
  } | null;
  blueKills: number;
  redKills: number;
  matchSeed: number;
  startedAtMs: number | null;
}

const rooms = new Map<string, RoomRecord>();

function generateUniqueRoomId(): string {
  for (let i = 0; i < 100; i++) {
    const num = 10000000 + crypto.randomInt(0, 90000000);
    const id = String(num);
    if (!rooms.has(id)) return id;
  }
  return String(Date.now()).slice(-8);
}

function makeToken(): string {
  return crypto.randomBytes(18).toString('hex');
}

function sanitizeName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return (s || 'Pilot').slice(0, 16);
}

function sanitizeHeroId(raw: unknown): string {
  const valid = new Set([
    'longshot', 'drcrow', 'andrometa', 'ronin', 'ranger',
    'titan', 'vex', 'luna', 'bolt', 'drake',
  ]);
  const id = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return valid.has(id) ? id : 'longshot';
}

function toPublicSnapshot(room: RoomRecord): PublicRoomSnapshot {
  return {
    roomId: room.roomId,
    status: room.status,
    createdAtMs: room.createdAtMs,
    expiresAtMs: room.expiresAtMs,
    host: {
      playerId: room.host.playerId,
      name: room.host.name,
      heroId: room.host.heroId,
      connected: room.host.connected,
    },
    guest: room.guest
      ? {
          playerId: room.guest.playerId,
          name: room.guest.name,
          heroId: room.guest.heroId,
          ready: room.guest.ready,
          connected: room.guest.connected,
        }
      : null,
    blueKills: room.blueKills,
    redKills: room.redKills,
    matchSeed: room.matchSeed,
    startedAtMs: room.startedAtMs,
  };
}

function sendJson(ws: WebSocket | null, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore closed socket race
  }
}

function broadcastRoom(room: RoomRecord, extraType?: string, extraData?: Record<string, unknown>): void {
  const msg = {
    type: extraType ?? 'ROOM_UPDATE',
    room: toPublicSnapshot(room),
    ...(extraData ?? {}),
  };
  sendJson(room.host.ws, msg);
  if (room.guest) sendJson(room.guest.ws, msg);
}

function isExpired(room: RoomRecord): boolean {
  return room.status === 'CLOSED' || Date.now() > room.expiresAtMs;
}

// Cleanup expired rooms every 30s
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of rooms.entries()) {
    if (room.status === 'CLOSED' || now > room.expiresAtMs) {
      broadcastRoom(room, 'ROOM_EXPIRED', { message: 'Room Expired' });
      room.host.ws?.close();
      room.guest?.ws?.close();
      rooms.delete(id);
    }
  }
}, 30_000);

function findPlayerRole(room: RoomRecord, token: string): 'host' | 'guest' | null {
  if (room.host.token === token) return 'host';
  if (room.guest && room.guest.token === token) return 'guest';
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // POST /api/rooms — Host creates a new private 1v1 room (system generates 8-digit ID)
  app.post('/api/rooms', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!PASSWORD_RE.test(password)) {
      res.status(400).json({ error: 'Password must be exactly 4 digits' });
      return;
    }
    const hostName = sanitizeName(req.body?.playerName);
    const hostHeroId = sanitizeHeroId(req.body?.heroId);
    const roomId = generateUniqueRoomId();
    const now = Date.now();
    const hostSlot: PlayerSlot = {
      playerId: `host_${crypto.randomBytes(4).toString('hex')}`,
      token: makeToken(),
      name: hostName,
      heroId: hostHeroId,
      ready: true,
      connected: false,
      lastSeenMs: now,
      lastDeathAtMs: 0,
      ws: null,
    };
    const room: RoomRecord = {
      roomId,
      password,
      status: 'WAITING',
      createdAtMs: now,
      expiresAtMs: now + ROOM_TTL_MS,
      host: hostSlot,
      guest: null,
      blueKills: 0,
      redKills: 0,
      matchSeed: crypto.randomInt(1, 9999999),
      startedAtMs: null,
    };
    rooms.set(roomId, room);

    res.status(201).json({
      room: toPublicSnapshot(room),
      role: 'host',
      playerId: hostSlot.playerId,
      token: hostSlot.token,
      password: room.password,
    });
  });

  // POST /api/rooms/join — Guest joins an existing private room with exact 8-digit ID + 4-digit password
  app.post('/api/rooms/join', (req: Request, res: Response) => {
    const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (!ROOM_ID_RE.test(roomId)) {
      res.status(400).json({ error: 'Room ID must be exactly 8 digits' });
      return;
    }
    if (!PASSWORD_RE.test(password)) {
      res.status(400).json({ error: 'Password must be exactly 4 digits' });
      return;
    }

    const room = rooms.get(roomId);
    if (!room) {
      res.status(404).json({ error: 'Room Not Found' });
      return;
    }
    if (isExpired(room)) {
      rooms.delete(roomId);
      res.status(410).json({ error: 'Room Expired' });
      return;
    }
    if (room.password !== password) {
      res.status(403).json({ error: 'Incorrect Room Password' });
      return;
    }
    if (room.status === 'IN_MATCH') {
      res.status(409).json({ error: 'Room Is Full' });
      return;
    }
    if (room.guest !== null) {
      res.status(409).json({ error: 'Room Is Full' });
      return;
    }

    const now = Date.now();
    const guestSlot: PlayerSlot = {
      playerId: `guest_${crypto.randomBytes(4).toString('hex')}`,
      token: makeToken(),
      name: sanitizeName(req.body?.playerName),
      heroId: sanitizeHeroId(req.body?.heroId),
      ready: false,
      connected: false,
      lastSeenMs: now,
      lastDeathAtMs: 0,
      ws: null,
    };
    room.guest = guestSlot;
    room.expiresAtMs = now + ROOM_TTL_MS;
    broadcastRoom(room, 'ROOM_UPDATE', { event: 'GUEST_JOINED' });

    res.status(200).json({
      room: toPublicSnapshot(room),
      role: 'guest',
      playerId: guestSlot.playerId,
      token: guestSlot.token,
    });
  });

  // GET /api/rooms/:roomId — Fallback snapshot query (for reconnect/status check)
  app.get('/api/rooms/:roomId', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) {
      res.status(404).json({ error: 'Room Not Found' });
      return;
    }
    if (isExpired(room)) {
      rooms.delete(roomId);
      res.status(410).json({ error: 'Room Expired' });
      return;
    }
    res.json({ room: toPublicSnapshot(room) });
  });

  // Create HTTP server wrapping Express + WebSocket upgrade handler
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/duel' });

  wss.on('connection', (ws: WebSocket) => {
    let boundRoomId: string | null = null;
    let boundRole: 'host' | 'guest' | null = null;
    let boundToken: string | null = null;

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'AUTH') {
        const roomId = String(msg.roomId || '').trim();
        const token = String(msg.token || '').trim();
        const room = rooms.get(roomId);
        if (!room) {
          sendJson(ws, { type: 'ERROR', error: 'Room Not Found' });
          return;
        }
        if (isExpired(room)) {
          rooms.delete(roomId);
          sendJson(ws, { type: 'ROOM_EXPIRED', error: 'Room Expired' });
          return;
        }
        const role = findPlayerRole(room, token);
        if (!role) {
          sendJson(ws, { type: 'ERROR', error: 'Unauthorized room token' });
          return;
        }

        boundRoomId = roomId;
        boundRole = role;
        boundToken = token;

        const slot = role === 'host' ? room.host : room.guest!;
        slot.ws = ws;
        slot.connected = true;
        slot.lastSeenMs = Date.now();
        room.expiresAtMs = Date.now() + ROOM_TTL_MS;

        broadcastRoom(room, 'ROOM_UPDATE', { event: 'PRESENCE' });
        return;
      }

      if (!boundRoomId || !boundRole || !boundToken) return;
      const room = rooms.get(boundRoomId);
      if (!room || isExpired(room)) {
        sendJson(ws, { type: 'ROOM_EXPIRED', error: 'Room Expired' });
        return;
      }
      const slot = boundRole === 'host' ? room.host : room.guest;
      if (!slot || slot.token !== boundToken) return;
      slot.lastSeenMs = Date.now();
      room.expiresAtMs = Date.now() + ROOM_TTL_MS;

      if (type === 'SET_HERO') {
        slot.heroId = sanitizeHeroId(msg.heroId);
        broadcastRoom(room, 'ROOM_UPDATE', { event: 'HERO_CHANGED' });
        return;
      }

      if (type === 'SET_READY') {
        if (boundRole !== 'guest') return;
        slot.ready = Boolean(msg.ready);
        broadcastRoom(room, 'ROOM_UPDATE', { event: slot.ready ? 'GUEST_READY' : 'GUEST_UNREADY' });
        return;
      }

      if (type === 'START_MATCH') {
        if (boundRole !== 'host') {
          sendJson(ws, { type: 'ERROR', error: 'Only the Host can start the match' });
          return;
        }
        if (!room.guest || !room.guest.connected) {
          sendJson(ws, { type: 'ERROR', error: 'Wait for a guest to join' });
          return;
        }
        if (!room.guest.ready) {
          sendJson(ws, { type: 'ERROR', error: 'Guest must press READY first' });
          return;
        }
        if (!room.host.connected) {
          sendJson(ws, { type: 'ERROR', error: 'Host disconnected' });
          return;
        }
        room.status = 'IN_MATCH';
        room.blueKills = 0;
        room.redKills = 0;
        room.startedAtMs = Date.now();
        broadcastRoom(room, 'MATCH_START', { startedAtMs: room.startedAtMs, matchSeed: room.matchSeed });
        return;
      }

      if (type === 'LEAVE_ROOM') {
        if (boundRole === 'host') {
          room.status = 'CLOSED';
          broadcastRoom(room, 'ROOM_CLOSED', { message: 'Host closed the room' });
          room.guest?.ws?.close();
          rooms.delete(boundRoomId);
        } else if (room.status === 'IN_MATCH') {
          room.status = 'CLOSED';
          broadcastRoom(room, 'ROOM_CLOSED', { message: 'Opponent left the match' });
          room.guest = null;
          rooms.delete(boundRoomId);
        } else {
          room.guest = null;
          room.status = 'WAITING';
          broadcastRoom(room, 'ROOM_UPDATE', { event: 'GUEST_LEFT' });
        }
        boundRoomId = null;
        return;
      }

      // Real-time 1v1 combat relay (forwards player state/shots/hits directly to opponent)
      const opponent = boundRole === 'host' ? room.guest : room.host;
      if (type === 'MATCH_STATE' && opponent?.ws && room.status === 'IN_MATCH') {
        sendJson(opponent.ws, {
          type: 'OPP_STATE',
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          z: Number(msg.z) || 0,
          yaw: Number(msg.yaw) || 0,
          vx: Number(msg.vx) || 0,
          vz: Number(msg.vz) || 0,
          crouching: Boolean(msg.crouching),
          sprinting: Boolean(msg.sprinting),
          hp: Math.max(0, Math.round(Number(msg.hp) || 0)),
          alive: Boolean(msg.alive),
          muzzleFlash: Number(msg.muzzleFlash) || 0,
          recoil: Number(msg.recoil) || 0,
        });
        return;
      }

      if (type === 'MATCH_HIT' && opponent?.ws && room.status === 'IN_MATCH') {
        const dmg = Math.max(1, Math.min(400, Math.round(Number(msg.damage) || 0)));
        sendJson(opponent.ws, {
          type: 'OPP_HIT',
          damage: dmg,
          crit: Boolean(msg.crit),
          fromX: Number(msg.fromX) || 0,
          fromZ: Number(msg.fromZ) || 0,
        });
        return;
      }

      if (type === 'MATCH_DEATH' && room.status === 'IN_MATCH') {
        // Victim-reported death: authoritative opposite-side kill attribution with cooldown guard
        const now = Date.now();
        if (now - slot.lastDeathAtMs < 1200) return;
        slot.lastDeathAtMs = now;
        const killerRole: 'host' | 'guest' = boundRole === 'host' ? 'guest' : 'host';
        if (killerRole === 'host') room.blueKills++;
        else room.redKills++;
        broadcastRoom(room, 'MATCH_SCORE', {
          blueKills: room.blueKills,
          redKills: room.redKills,
          killerRole,
        });
        if (room.blueKills >= 5 || room.redKills >= 5) {
          room.status = 'CLOSED';
          broadcastRoom(room, 'MATCH_END', {
            winnerRole: room.blueKills >= 5 ? 'host' : 'guest',
            blueKills: room.blueKills,
            redKills: room.redKills,
          });
        }
        return;
      }

      if (type === 'MATCH_KILL' && room.status === 'IN_MATCH') {
        // Legacy fallback: guarded against rapid double triggers
        const now = Date.now();
        const victim = boundRole === 'host' ? room.guest : room.host;
        if (victim && now - victim.lastDeathAtMs < 1200) return;
        if (victim) victim.lastDeathAtMs = now;
        if (boundRole === 'host') room.blueKills++;
        else room.redKills++;
        broadcastRoom(room, 'MATCH_SCORE', {
          blueKills: room.blueKills,
          redKills: room.redKills,
          killerRole: boundRole,
        });
        if (room.blueKills >= 5 || room.redKills >= 5) {
          room.status = 'CLOSED';
          broadcastRoom(room, 'MATCH_END', {
            winnerRole: room.blueKills >= 5 ? 'host' : 'guest',
            blueKills: room.blueKills,
            redKills: room.redKills,
          });
        }
        return;
      }

      if (type === 'MATCH_TRACER' && opponent?.ws && room.status === 'IN_MATCH') {
        sendJson(opponent.ws, {
          type: 'OPP_TRACER',
          x1: Number(msg.x1) || 0,
          y1: Number(msg.y1) || 1.5,
          z1: Number(msg.z1) || 0,
          x2: Number(msg.x2) || 0,
          y2: Number(msg.y2) || 1.5,
          z2: Number(msg.z2) || 0,
          colorHex: Number(msg.colorHex) || 0xff334b,
        });
        return;
      }
    });

    ws.on('close', () => {
      if (!boundRoomId || !boundRole) return;
      const room = rooms.get(boundRoomId);
      if (!room) return;
      const slot = boundRole === 'host' ? room.host : room.guest;
      if (!slot || slot.ws !== ws) return;
      slot.connected = false;
      slot.ws = null;
      if (boundRole === 'guest' && room.status === 'WAITING') {
        slot.ready = false;
      }
      broadcastRoom(room, 'ROOM_UPDATE', {
        event: boundRole === 'host' ? 'HOST_DISCONNECTED' : 'GUEST_DISCONNECTED',
      });
    });
  });

  // Mount Vite dev middleware OR production static dist/
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not Found' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Build missing. Run npm run build first.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FRAGGO server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FRAGGO server:', err);
  process.exit(1);
});
