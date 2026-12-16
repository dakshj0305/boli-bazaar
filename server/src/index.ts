import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server, Socket } from 'socket.io';
import { randomInt } from 'node:crypto';
import { act, addPlayer, createRoom, publicState, startGame } from './game.js';
import type { RoomState } from '../../shared/types.js';

type Seat = { code: string; playerId: string };
type Ack = (result: { ok: boolean; code?: string; message?: string }) => void;

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '32kb' }));

app.get('/', (_req, res) => res.json({ service: 'Boli Bazaar multiplayer', status: 'online' }));
app.get('/health', (_req, res) => res.status(200).json({ ok: true, service: 'Boli Bazaar multiplayer', version: '1.0.0' }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['polling', 'websocket'],
  pingInterval: 10000,
  pingTimeout: 25000,
  connectTimeout: 20000,
  maxHttpBufferSize: 1e6
});

const rooms = new Map<string, RoomState>();
const socketPlayers = new Map<string, Seat>();
const playerSockets = new Map<string, string>();
const seatKey = (code: string, playerId: string) => `${code}:${playerId}`;

const makeCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('');
  } while (rooms.has(code));
  return code;
};

const sendState = (code: string) => {
  const room = rooms.get(code);
  if (room) io.to(code).emit('room:state', publicState(room));
};

const fail = (socket: Socket, error: unknown, ack?: Ack) => {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  socket.emit('app:error', { message });
  ack?.({ ok: false, message });
};

const attachSeat = (socket: Socket, code: string, playerId: string) => {
  const key = seatKey(code, playerId);
  const previousSocketId = playerSockets.get(key);
  if (previousSocketId && previousSocketId !== socket.id) {
    socketPlayers.delete(previousSocketId);
    io.sockets.sockets.get(previousSocketId)?.disconnect(true);
  }
  socket.join(code);
  socketPlayers.set(socket.id, { code, playerId });
  playerSockets.set(key, socket.id);
};

io.on('connection', (socket) => {
  socket.on('room:create', (payload: { playerId?: string; name?: string }, ack?: Ack) => {
    try {
      const id = String(payload?.playerId || '').trim().slice(0, 80);
      const name = String(payload?.name || '').trim().slice(0, 18);
      if (!id || name.length < 2) throw new Error('Enter a name with at least 2 characters.');
      const code = makeCode();
      const room = createRoom(code, id, name);
      rooms.set(code, room);
      attachSeat(socket, code, id);
      sendState(code);
      ack?.({ ok: true, code });
    } catch (error) {
      fail(socket, error, ack);
    }
  });

  socket.on('room:join', (payload: { code?: string; playerId?: string; name?: string }, ack?: Ack) => {
    try {
      const code = String(payload?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const id = String(payload?.playerId || '').trim().slice(0, 80);
      const name = String(payload?.name || '').trim().slice(0, 18);
      const room = rooms.get(code);
      if (!room) throw new Error('Room not found. Check the invite code.');
      if (!id || name.length < 2) throw new Error('Enter a name with at least 2 characters.');
      const existing = room.players.find((player) => player.id === id);
      if (existing) {
        existing.connected = true;
      } else {
        addPlayer(room, id, name);
      }
      attachSeat(socket, code, id);
      sendState(code);
      ack?.({ ok: true, code });
    } catch (error) {
      fail(socket, error, ack);
    }
  });

  socket.on('room:rejoin', (payload: { code?: string; playerId?: string }, ack?: Ack) => {
    try {
      const code = String(payload?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const id = String(payload?.playerId || '').trim().slice(0, 80);
      const room = rooms.get(code);
      const player = room?.players.find((entry) => entry.id === id);
      if (!room || !player) throw new Error('Your previous seat could not be found.');
      player.connected = true;
      attachSeat(socket, code, id);
      sendState(code);
      ack?.({ ok: true, code });
    } catch (error) {
      fail(socket, error, ack);
    }
  });

  socket.on('game:start', (_payload: unknown, ack?: Ack) => {
    try {
      const seat = socketPlayers.get(socket.id);
      if (!seat) throw new Error('Join a room first.');
      const room = rooms.get(seat.code);
      if (!room) throw new Error('Room no longer exists.');
      if (room.hostId !== seat.playerId) throw new Error('Only the host can start the game.');
      startGame(room);
      sendState(seat.code);
      ack?.({ ok: true, code: seat.code });
    } catch (error) {
      fail(socket, error, ack);
    }
  });

  socket.on('game:act', (payload: { action?: 'bid' | 'pass'; amount?: number }, ack?: Ack) => {
    try {
      const seat = socketPlayers.get(socket.id);
      if (!seat) throw new Error('Join a room first.');
      const room = rooms.get(seat.code);
      if (!room) throw new Error('Room no longer exists.');
      if (payload?.action !== 'bid' && payload?.action !== 'pass') throw new Error('Unknown auction action.');
      act(room, seat.playerId, payload.action, payload.amount);
      sendState(seat.code);
      ack?.({ ok: true, code: seat.code });
    } catch (error) {
      fail(socket, error, ack);
    }
  });

  socket.on('disconnect', () => {
    const seat = socketPlayers.get(socket.id);
    if (!seat) return;
    socketPlayers.delete(socket.id);
    const key = seatKey(seat.code, seat.playerId);
    if (playerSockets.get(key) !== socket.id) return;
    playerSockets.delete(key);
    const room = rooms.get(seat.code);
    const player = room?.players.find((entry) => entry.id === seat.playerId);
    if (player) {
      player.connected = false;
      sendState(seat.code);
    }
  });
});

const port = Number(process.env.PORT || 3001);
httpServer.listen(port, '0.0.0.0', () => {
  console.log(`Boli Bazaar multiplayer server listening on ${port}`);
});
