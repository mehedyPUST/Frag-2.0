export interface OnlineRoomSnapshot {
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

export interface OnlineDuelSession {
  roomId: string;
  password?: string;
  role: 'host' | 'guest';
  playerId: string;
  token: string;
  room: OnlineRoomSnapshot;
}

export interface OpponentNetState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  crouching: boolean;
  sprinting: boolean;
  hp: number;
  alive: boolean;
  muzzleFlash: number;
  recoil: number;
}

export type DuelServerEvent =
  | { type: 'ROOM_UPDATE'; room: OnlineRoomSnapshot; event?: string }
  | { type: 'MATCH_START'; room: OnlineRoomSnapshot; startedAtMs: number; matchSeed: number }
  | { type: 'MATCH_SCORE'; room: OnlineRoomSnapshot; blueKills: number; redKills: number; killerRole: 'host' | 'guest' }
  | { type: 'MATCH_END'; room: OnlineRoomSnapshot; winnerRole: 'host' | 'guest'; blueKills: number; redKills: number }
  | { type: 'ROOM_CLOSED'; message: string }
  | { type: 'ROOM_EXPIRED'; error?: string; message?: string }
  | { type: 'ERROR'; error: string }
  | ({ type: 'OPP_STATE' } & OpponentNetState)
  | { type: 'OPP_HIT'; damage: number; crit: boolean; fromX: number; fromZ: number }
  | { type: 'OPP_TRACER'; x1: number; y1: number; z1: number; x2: number; y2: number; z2: number; colorHex: number };

class DuelNetClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<(ev: DuelServerEvent) => void>();
  private connListeners = new Set<(connected: boolean) => void>();
  private activeAuth: { roomId: string; token: string } | null = null;
  public connected = false;

  public subscribe(cb: (ev: DuelServerEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public subscribeConnection(cb: (connected: boolean) => void): () => void {
    this.connListeners.add(cb);
    cb(this.connected);
    return () => this.connListeners.delete(cb);
  }

  private setConnected(val: boolean): void {
    if (this.connected === val) return;
    this.connected = val;
    for (const cb of this.connListeners) cb(val);
  }

  public async createRoom(params: { password: string; playerName: string; heroId: string }): Promise<OnlineDuelSession> {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to create room');
    }
    const session: OnlineDuelSession = {
      roomId: data.room.roomId,
      password: data.password,
      role: 'host',
      playerId: data.playerId,
      token: data.token,
      room: data.room,
    };
    this.connect(session.roomId, session.token);
    return session;
  }

  public async joinRoom(params: { roomId: string; password: string; playerName: string; heroId: string }): Promise<OnlineDuelSession> {
    const res = await fetch('/api/rooms/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to join room');
    }
    const session: OnlineDuelSession = {
      roomId: data.room.roomId,
      role: 'guest',
      playerId: data.playerId,
      token: data.token,
      room: data.room,
    };
    this.connect(session.roomId, session.token);
    return session;
  }

  public connect(roomId: string, token: string): void {
    this.disconnect(false);
    this.activeAuth = { roomId, token };
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/duel`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.setConnected(true);
      ws.send(JSON.stringify({ type: 'AUTH', roomId, token }));
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as DuelServerEvent;
        for (const cb of this.listeners) cb(parsed);
      } catch {
        // ignore malformed packet
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.setConnected(false);
      }
    };

    ws.onerror = () => {
      this.setConnected(false);
    };
  }

  public send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {
        // ignore
      }
    }
  }

  public setHero(heroId: string): void {
    this.send({ type: 'SET_HERO', heroId });
  }

  public setReady(ready: boolean): void {
    this.send({ type: 'SET_READY', ready });
  }

  public startMatch(): void {
    this.send({ type: 'START_MATCH' });
  }

  public leaveRoom(): void {
    if (this.activeAuth) {
      this.send({ type: 'LEAVE_ROOM' });
    }
    this.disconnect(true);
  }

  public sendMatchState(st: OpponentNetState): void {
    this.send({ type: 'MATCH_STATE', ...st });
  }

  public sendMatchHit(damage: number, crit: boolean, fromX: number, fromZ: number): void {
    this.send({ type: 'MATCH_HIT', damage, crit, fromX, fromZ });
  }

  public sendMatchKill(): void {
    this.send({ type: 'MATCH_KILL' });
  }

  public sendMatchDeath(): void {
    this.send({ type: 'MATCH_DEATH' });
  }

  public sendMatchTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, colorHex: number): void {
    this.send({ type: 'MATCH_TRACER', x1, y1, z1, x2, y2, z2, colorHex });
  }

  public disconnect(clearAuth = true): void {
    if (clearAuth) this.activeAuth = null;
    if (this.ws) {
      const w = this.ws;
      this.ws = null;
      try { w.close(); } catch { /* ignore */ }
    }
    this.setConnected(false);
  }
}

export const duelNet = new DuelNetClient();
