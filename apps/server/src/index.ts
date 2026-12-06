import "dotenv/config";
import http from "http";
import { randomUUID } from "crypto";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import {
  createGame,
  applyMove,
  bestMove,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type Difficulty,
  type GameState,
  type Player,
  type RoomView,
} from "@connect4/game-core";
import { createStore, type Store } from "./store";
import { authRouter } from "./auth";

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
const store: Store = createStore();

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use("/auth", authRouter(store));
app.get("/health", (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: { origin: CLIENT_ORIGIN },
});

// ---------- in-memory state ----------
interface Seat {
  socketId: string | null;
  name: string;
} // socketId null = AI bot / left
interface Room {
  id: string;
  state: GameState;
  seats: Record<Player, Seat>;
  vsAI: boolean;
  difficulty: Difficulty;
  finished: boolean;
  moves: number[]; // columns played, in order
  deltas: Partial<Record<Player, number>>;
}

const rooms = new Map<string, Room>();
const socketRoom = new Map<string, string>(); // socketId -> roomId
const socketName = new Map<string, string>(); // socketId -> display name
const onlineNames = new Map<string, string>(); // lowercase name -> socketId
let waiting: string[] = []; // matchmaking queue (socket ids)

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
const PLAYERS: Player[] = [1, 2];

// ---------- helpers ----------
function seatOf(room: Room, socketId: string): Player | null {
  if (room.seats[1].socketId === socketId) return 1;
  if (room.seats[2].socketId === socketId) return 2;
  return null;
}

function viewFor(room: Room, seat: Player): RoomView {
  return {
    roomId: room.id,
    state: room.state,
    names: { 1: room.seats[1].name, 2: room.seats[2].name },
    you: seat,
    vsAI: room.vsAI,
    ratingDelta: room.deltas[seat],
  };
}

function broadcast(room: Room) {
  for (const seat of PLAYERS) {
    const id = room.seats[seat].socketId;
    if (id) io.to(id).emit("game_update", viewFor(room, seat));
  }
}

/** Called once when a game ends: updates ELO (human vs human) and saves the game. */
async function settle(room: Room) {
  if (room.finished) return;
  room.finished = true; // set first so nothing can settle twice while we await
  try {
    const { status, winner } = room.state;
    if (!room.vsAI) {
      const score = status === "draw" ? 0.5 : winner === 1 ? 1 : 0;
      const r = await store.applyResult(
        room.seats[1].name,
        room.seats[2].name,
        score,
      );
      room.deltas = { 1: r.deltaA, 2: r.deltaB };
    }
    await store.saveGame({
      id: room.id,
      player1: room.seats[1].name,
      player2: room.seats[2].name,
      vsAI: room.vsAI,
      difficulty: room.vsAI ? room.difficulty : null,
      winner: status === "draw" ? null : winner,
      moves: room.moves,
    });
  } catch (e) {
    console.error("Failed to save game result:", e);
  }
}

function playMove(room: Room, col: number) {
  room.state = applyMove(room.state, col); // throws on illegal move
  room.moves.push(col);
}

async function afterMove(room: Room) {
  if (room.state.status !== "playing") await settle(room);
  broadcast(room);
  scheduleAI(room);
}

function scheduleAI(room: Room) {
  if (!room.vsAI || room.finished || room.state.status !== "playing") return;
  const seat = room.state.turn;
  if (room.seats[seat].socketId !== null) return; // human's turn
  setTimeout(() => {
    if (!rooms.has(room.id) || room.finished) return;
    try {
      playMove(room, bestMove(room.state, room.difficulty));
    } catch {
      return;
    }
    void afterMove(room);
  }, 500);
}

function createRoom(
  s1: Seat,
  s2: Seat,
  vsAI: boolean,
  difficulty: Difficulty = "medium",
) {
  const room: Room = {
    id: randomUUID(),
    state: createGame(),
    seats: { 1: s1, 2: s2 },
    vsAI,
    difficulty,
    finished: false,
    moves: [],
    deltas: {},
  };
  rooms.set(room.id, room);
  for (const seat of PLAYERS) {
    const id = room.seats[seat].socketId;
    if (id) socketRoom.set(id, room.id);
  }
  broadcast(room);
  scheduleAI(room);
}

/** A player leaves (button or disconnect). Unfinished PvP game = forfeit. */
async function leaveRoom(socketId: string) {
  const roomId = socketRoom.get(socketId);
  if (!roomId) return;
  socketRoom.delete(socketId);
  const room = rooms.get(roomId);
  if (!room) return;
  const seat = seatOf(room, socketId);
  if (seat === null) return;

  room.seats[seat].socketId = null;
  if (!room.finished) {
    if (room.vsAI) {
      room.finished = true;
    } else {
      const other: Player = seat === 1 ? 2 : 1;
      room.state = {
        ...room.state,
        status: "won",
        winner: other,
        winningCells: [],
      };
      await settle(room);
      broadcast(room);
    }
  }
  const humansLeft = PLAYERS.some((s) => room.seats[s].socketId !== null);
  if (!humansLeft) rooms.delete(room.id);
}

// ---------- socket handlers ----------
io.on("connection", (socket) => {
  socket.on("join", async (rawName, cb) => {
    const name = String(rawName ?? "").trim();
    if (!/^[A-Za-z0-9_ -]{2,16}$/.test(name)) {
      return cb({
        ok: false,
        error: "Name must be 2-16 characters: letters, numbers, space, _ or -",
      });
    }
    const key = name.toLowerCase();
    const owner = onlineNames.get(key);
    if (owner && owner !== socket.id)
      return cb({ ok: false, error: "That name is already online" });

    const old = socketName.get(socket.id);
    if (old) onlineNames.delete(old.toLowerCase());
    socketName.set(socket.id, name);
    onlineNames.set(key, socket.id);
    try {
      cb({ ok: true, player: await store.getOrCreate(name) });
    } catch (e) {
      console.error(e);
      cb({ ok: false, error: "Server error, try again" });
    }
  });

  socket.on("quick_match", () => {
    const name = socketName.get(socket.id);
    if (!name) return socket.emit("error_message", "Join first");
    if (socketRoom.has(socket.id) || waiting.includes(socket.id)) return;

    const opponent = waiting.shift();
    if (!opponent) {
      waiting.push(socket.id);
      return socket.emit("queue_status", true);
    }
    const [a, b] =
      Math.random() < 0.5 ? [opponent, socket.id] : [socket.id, opponent];
    createRoom(
      { socketId: a, name: socketName.get(a)! },
      { socketId: b, name: socketName.get(b)! },
      false,
    );
    io.to(opponent).emit("queue_status", false);
    socket.emit("queue_status", false);
  });

  socket.on("cancel_match", () => {
    waiting = waiting.filter((id) => id !== socket.id);
    socket.emit("queue_status", false);
  });

  socket.on("play_ai", (difficulty) => {
    const name = socketName.get(socket.id);
    if (!name) return socket.emit("error_message", "Join first");
    if (socketRoom.has(socket.id)) return;
    const level: Difficulty = DIFFICULTIES.includes(difficulty)
      ? difficulty
      : "medium";
    const human: Seat = { socketId: socket.id, name };
    const bot: Seat = { socketId: null, name: `Bot (${level})` };
    if (Math.random() < 0.5) createRoom(human, bot, true, level);
    else createRoom(bot, human, true, level);
  });

  socket.on("move", (col) => {
    const roomId = socketRoom.get(socket.id);
    const room = roomId ? rooms.get(roomId) : undefined;
    if (!room || room.state.status !== "playing") return;
    const seat = seatOf(room, socket.id);
    if (seat === null) return;
    if (room.state.turn !== seat)
      return socket.emit("error_message", "Not your turn");
    try {
      playMove(room, col); // server is the source of truth
    } catch (e) {
      return socket.emit("error_message", (e as Error).message);
    }
    void afterMove(room);
  });

  socket.on("leave_game", () => void leaveRoom(socket.id));

  socket.on("get_leaderboard", async (cb) => {
    try {
      cb(await store.leaderboard(10));
    } catch (e) {
      console.error(e);
      cb([]);
    }
  });

  socket.on("get_profile", async (cb) => {
    const name = socketName.get(socket.id);
    if (!name) return cb(null);
    try {
      cb(await store.getOrCreate(name));
    } catch (e) {
      console.error(e);
      cb(null);
    }
  });

  socket.on("disconnect", () => {
    void leaveRoom(socket.id);
    waiting = waiting.filter((id) => id !== socket.id);
    const name = socketName.get(socket.id);
    if (name) onlineNames.delete(name.toLowerCase());
    socketName.delete(socket.id);
  });
});

store
  .init()
  .then(() =>
    server.listen(PORT, () =>
      console.log(`Connect4 server listening on :${PORT}`),
    ),
  )
  .catch((e) => {
    console.error(
      "Could not start (is the database running and DATABASE_URL correct?):",
      e.message,
    );
    process.exit(1);
  });