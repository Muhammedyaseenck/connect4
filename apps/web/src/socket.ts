
import { io, type Socket } from "socket.io-client";

import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@connect4/game-core";

const URL =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV
    ? "http://localhost:3001"
    : "https://connect4-my1u.onrender.com");

export const socket: Socket<
  ServerToClientEvents,
  ClientToServerEvents
> = io(URL, {
  autoConnect: false,
  transports: ["websocket", "polling"],
});
