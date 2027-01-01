import type { HeroClassId, Team } from './types';
import type { DuelPlayerState, DuelShotEvent } from './engine';

export type RoomTransportMode = 'online' | 'offline';
export type RoomRole = 'host' | 'guest';

export interface RoomPeerInfo {
  name: string;
  heroId: HeroClassId;
  team: Team;
}

export interface RoomSnapshot {
  roomId: string;
  password: string;
  role: RoomRole;
  team: Team;
  transport: RoomTransportMode;
  started: boolean;
  host: RoomPeerInfo;
  guest: RoomPeerInfo | null;
}

export interface DuelCountdownEvent {
  seconds: number;
  startAt: number;
  hostHero: HeroClassId;
  guestHero: HeroClassId;
  hostName: string;
  guestName: string;
}

export interface DuelRoomHandlers {
  onSnapshot: (snap: RoomSnapshot | null) => void;
  onError: (msg: string) => void;
  onCountdown: (ev: DuelCountdownEvent) => void;
  onRemoteState: (state: DuelPlayerState) => void;
  onRemoteShot: (shot: DuelShotEvent) => void;
  onRemoteHit: (damage: number, crit: boolean) => void;
  onRemoteDied: () => void;
  onClosed: (reason: string) => void;
}

const OFFLINE_ROOMS_KEY = 'fraggo_offline_rooms_v1';
const ROOM_ID_RE = /^\d{8}$/;
const PASSWORD_RE = /^\d{4}$/;

interface StoredOfflineRoom {
  roomId: string;
  password: string;
  host: RoomPeerInfo;
  guest: RoomPeerInfo | null;
  started: boolean;
  updatedAt: number;
}

function readOfflineRooms(): Record<string, StoredOfflineRoom> {
  try {
    const raw = localStorage.getItem(OFFLINE_ROOMS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, StoredOfflineRoom>;
  } catch {
    return {};
  }
}

function writeOfflineRooms(map: Record<string, StoredOfflineRoom>): void {
  try {
    localStorage.setItem(OFFLINE_ROOMS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function generate8DigitRoomId(): string {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 1e9);
  }
  return String(10000000 + (arr[0] % 90000000));
}

export class DuelRoomClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private snap: RoomSnapshot | null = null;
  private handlers: DuelRoomHandlers;
  private senderTag = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  constructor(handlers: DuelRoomHandlers) {
    this.handlers = handlers;
  }

  public getSnapshot(): RoomSnapshot | null {
    return this.snap;
  }

  public hostRoom(
    transport: RoomTransportMode,
    roomId: string,
    password: string,
    name: string,
    heroId: HeroClassId
  ): void {
    const id = roomId.trim();
    const pw = password.trim();
    if (!ROOM_ID_RE.test(id)) {
      this.handlers.onError('Room ID must be exactly 8 numbers.');
      return;
    }
    if (!PASSWORD_RE.test(pw)) {
      this.handlers.onError('Password must be exactly 4 digits.');
      return;
    }
    this.close(false);

    if (transport === 'offline') {
      const rooms = readOfflineRooms();
      rooms[id] = {
        roomId: id,
        password: pw,
        host: { name, heroId, team: 'blue' },
        guest: null,
        started: false,
        updatedAt: Date.now(),
      };
      writeOfflineRooms(rooms);
      this.snap = {
        roomId: id,
        password: pw,
        role: 'host',
        team: 'blue',
        transport: 'offline',
        started: false,
        host: { name, heroId, team: 'blue' },
        guest: null,
      };
      this.openOfflineChannel(id);
      this.handlers.onSnapshot(this.snap);
      return;
    }

    this.openSocket(() => {
      this.snap = {
        roomId: id,
        password: pw,
        role: 'host',
        team: 'blue',
        transport: 'online',
        started: false,
        host: { name, heroId, team: 'blue' },
        guest: null,
      };
      this.sendWs({ type: 'room:host', roomId: id, password: pw, name, heroId });
    });
  }

  public joinRoom(
    transport: RoomTransportMode,
    roomId: string,
    password: string,
    name: string,
    heroId: HeroClassId
  ): void {
    const id = roomId.trim();
    const pw = password.trim();
    if (!ROOM_ID_RE.test(id) || !PASSWORD_RE.test(pw)) {
      this.handlers.onError('Enter an 8-digit Room ID and 4-digit Password.');
      return;
    }
    this.close(false);

    if (transport === 'offline') {
      const rooms = readOfflineRooms();
      const room = rooms[id];
      if (!room || room.password !== pw) {
        this.handlers.onError('Wrong Room ID or Password (check offline host tab).');
        return;
      }
      if (room.guest && room.started) {
        this.handlers.onError('Match already started.');
        return;
      }
      room.guest = { name, heroId, team: 'red' };
      room.updatedAt = Date.now();
      writeOfflineRooms(rooms);

      this.snap = {
        roomId: id,
        password: pw,
        role: 'guest',
        team: 'red',
        transport: 'offline',
        started: false,
        host: room.host,
        guest: room.guest,
      };
      this.openOfflineChannel(id);
      this.sendBc({ type: 'room:joined', guest: room.guest });
      this.handlers.onSnapshot(this.snap);
      return;
    }

    this.openSocket(() => {
      this.snap = {
        roomId: id,
        password: pw,
        role: 'guest',
        team: 'red',
        transport: 'online',
        started: false,
        host: { name: 'HOST', heroId: 'ranger', team: 'blue' },
        guest: { name, heroId, team: 'red' },
      };
      this.sendWs({ type: 'room:join', roomId: id, password: pw, name, heroId });
    });
  }

  public updateHero(heroId: HeroClassId): void {
    if (!this.snap) return;
    if (this.snap.role === 'host') {
      this.snap = { ...this.snap, host: { ...this.snap.host, heroId } };
    } else if (this.snap.guest) {
      this.snap = { ...this.snap, guest: { ...this.snap.guest, heroId } };
    }
    this.handlers.onSnapshot(this.snap);

    if (this.snap.transport === 'offline') {
      const rooms = readOfflineRooms();
      const r = rooms[this.snap.roomId];
      if (r) {
        if (this.snap.role === 'host') r.host.heroId = heroId;
        else if (r.guest) r.guest.heroId = heroId;
        writeOfflineRooms(rooms);
      }
      this.sendBc({ type: 'room:hero', role: this.snap.role, heroId });
    } else {
      this.sendWs({ type: 'room:hero', heroId });
    }
  }

  public startMatch(): void {
    if (!this.snap || this.snap.role !== 'host') return;
    if (!this.snap.guest) {
      this.handlers.onError('Wait for your opponent to join first.');
      return;
    }
    if (this.snap.transport === 'offline') {
      const rooms = readOfflineRooms();
      const r = rooms[this.snap.roomId];
      if (r) {
        r.started = true;
        writeOfflineRooms(rooms);
      }
      const ev: DuelCountdownEvent = {
        seconds: 3,
        startAt: Date.now() + 3000,
        hostHero: this.snap.host.heroId,
        guestHero: this.snap.guest.heroId,
        hostName: this.snap.host.name,
        guestName: this.snap.guest.name,
      };
      this.snap = { ...this.snap, started: true };
      this.handlers.onSnapshot(this.snap);
      this.sendBc({ type: 'match:countdown', ...ev });
      this.handlers.onCountdown(ev);
    } else {
      this.sendWs({ type: 'match:start' });
    }
  }

  public sendState(state: DuelPlayerState): void {
    this.sendDuel({ type: 'duel:state', state });
  }

  public sendShot(shot: DuelShotEvent): void {
    this.sendDuel({ type: 'duel:shot', shot });
  }

  public sendHit(damage: number, crit: boolean): void {
    this.sendDuel({ type: 'duel:hit', damage, crit });
  }

  public sendDied(): void {
    this.sendDuel({ type: 'duel:died' });
  }

  public close(notify = true): void {
    if (this.snap?.transport === 'offline') {
      if (this.snap.role === 'host') {
        const rooms = readOfflineRooms();
        delete rooms[this.snap.roomId];
        writeOfflineRooms(rooms);
        this.sendBc({ type: 'room:closed', reason: 'Host closed the room.' });
      } else {
        this.sendBc({ type: 'peer:left', reason: 'Opponent left the room.' });
      }
    } else if (this.ws) {
      this.sendWs({ type: 'room:leave' });
    }

    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }
    this.snap = null;
    if (notify) this.handlers.onSnapshot(null);
  }

  private sendDuel(payload: Record<string, unknown>): void {
    if (!this.snap) return;
    if (this.snap.transport === 'offline') this.sendBc(payload);
    else this.sendWs(payload);
  }

  private sendWs(payload: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  private sendBc(payload: Record<string, unknown>): void {
    if (!this.bc) return;
    this.bc.postMessage({ ...payload, _sender: this.senderTag });
  }

  private openOfflineChannel(roomId: string): void {
    if (typeof BroadcastChannel === 'undefined') {
      this.handlers.onError('Offline local sync unavailable in this browser.');
      return;
    }
    this.bc = new BroadcastChannel(`fraggo_1v1_room_${roomId}`);
    this.bc.onmessage = (ev) => {
      const msg = ev.data as Record<string, unknown>;
      if (!msg || msg._sender === this.senderTag) return;
      this.handleIncoming(msg);
    };
  }

  private openSocket(onOpen: () => void): void {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    let opened = false;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      opened = true;
      onOpen();
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        this.handleIncoming(msg);
      } catch {
        // ignore invalid packet
      }
    };
    ws.onerror = () => {
      if (!opened) {
        this.handlers.onError('Online server unreachable — switch to Offline Local mode.');
        this.snap = null;
        this.handlers.onSnapshot(null);
      }
    };
    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
      }
    };
  }

  private handleIncoming(msg: Record<string, unknown>): void {
    const type = String(msg.type || '');
    if (type === 'room:error') {
      this.handlers.onError(String(msg.message || 'Room error.'));
      if (this.ws && this.snap && !this.snap.started) {
        this.snap = null;
        this.handlers.onSnapshot(null);
      }
      return;
    }
    if (type === 'room:update' && this.snap) {
      this.snap = {
        ...this.snap,
        started: Boolean(msg.started),
        host: msg.host as RoomPeerInfo,
        guest: (msg.guest as RoomPeerInfo | null) ?? null,
      };
      this.handlers.onSnapshot(this.snap);
      return;
    }
    if (type === 'room:joined' && this.snap && this.snap.role === 'host') {
      this.snap = { ...this.snap, guest: msg.guest as RoomPeerInfo };
      this.handlers.onSnapshot(this.snap);
      return;
    }
    if (type === 'room:hero' && this.snap) {
      const r = msg.role as RoomRole;
      const heroId = msg.heroId as HeroClassId;
      if (r === 'host') this.snap = { ...this.snap, host: { ...this.snap.host, heroId } };
      else if (this.snap.guest) this.snap = { ...this.snap, guest: { ...this.snap.guest, heroId } };
      this.handlers.onSnapshot(this.snap);
      return;
    }
    if (type === 'match:countdown') {
      if (this.snap) {
        this.snap = { ...this.snap, started: true };
        this.handlers.onSnapshot(this.snap);
      }
      this.handlers.onCountdown({
        seconds: Number(msg.seconds) || 3,
        startAt: Number(msg.startAt) || Date.now() + 3000,
        hostHero: (msg.hostHero as HeroClassId) || 'ranger',
        guestHero: (msg.guestHero as HeroClassId) || 'titan',
        hostName: String(msg.hostName || 'HOST'),
        guestName: String(msg.guestName || 'CHALLENGER'),
      });
      return;
    }
    if (type === 'room:closed') {
      const reason = String(msg.reason || 'Room closed.');
      this.close(true);
      this.handlers.onClosed(reason);
      return;
    }
    if (type === 'peer:left') {
      if (this.snap) {
        this.snap = { ...this.snap, guest: null, started: false };
        this.handlers.onSnapshot(this.snap);
      }
      this.handlers.onError(String(msg.reason || 'Opponent disconnected.'));
      return;
    }
    if (type === 'duel:state' && msg.state) {
      this.handlers.onRemoteState(msg.state as DuelPlayerState);
      return;
    }
    if (type === 'duel:shot' && msg.shot) {
      this.handlers.onRemoteShot(msg.shot as DuelShotEvent);
      return;
    }
    if (type === 'duel:hit') {
      this.handlers.onRemoteHit(Number(msg.damage) || 0, Boolean(msg.crit));
      return;
    }
    if (type === 'duel:died') {
      this.handlers.onRemoteDied();
    }
  }
}
