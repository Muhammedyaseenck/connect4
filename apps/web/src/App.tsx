import { useEffect, useRef, useState } from "react";
import type { PlayerRecord, RoomView } from "@connect4/game-core";
import { socket } from "./socket";
import { clearSession, loginRequest, register, saveSession, type AuthResult } from "./api";
import Landing from "./components/Landing";
import Lobby from "./components/Lobby";
import Game from "./components/Game";

export default function App() {
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [queued, setQueued] = useState(false);
  const [toast, setToast] = useState("");
  const loggingOut = useRef(false);

  useEffect(() => {
    let timer: number | undefined;
    const say = (m: string) => {
      setToast(m);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setToast(""), 3500);
    };
    const onUpdate = (v: RoomView) => setView(v);
    const onQueue = (q: boolean) => setQueued(q);
    const onDisconnect = () => {
      setPlayer(null);
      setView(null);
      setQueued(false);
      if (loggingOut.current) loggingOut.current = false;
      else say("Lost connection to the server. Please log in again.");
    };
    socket.on("game_update", onUpdate);
    socket.on("queue_status", onQueue);
    socket.on("error_message", say);
    socket.on("disconnect", onDisconnect);
    return () => {
      window.clearTimeout(timer);
      socket.off("game_update", onUpdate);
      socket.off("queue_status", onQueue);
      socket.off("error_message", say);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  /** Connects the game socket and joins under this name. Resolves to an error message, or null when joined. */
  function joinGame(name: string): Promise<string | null> {
    loggingOut.current = false;
    return new Promise((resolve) => {
      const join = () =>
        socket.emit("join", name, (res) => {
          if (res.ok && res.player) {
            setPlayer(res.player);
            resolve(null);
          } else {
            resolve(res.error ?? "Could not join");
          }
        });
      if (socket.connected) return join();

      const onFail = () => {
        socket.off("connect", onOk);
        socket.disconnect();
        resolve("Can't reach the game server. Is it running on port 3001?");
      };
      const onOk = () => {
        socket.off("connect_error", onFail);
        join();
      };
      socket.once("connect", onOk);
      socket.once("connect_error", onFail);
      socket.connect();
    });
  }

  /** Runs a login or register request, then joins the game. Resolves to an error message, or null. */
  async function authenticate(request: () => Promise<AuthResult>): Promise<string | null> {
    try {
      const session = await request();
      const err = await joinGame(session.username);
      if (!err) saveSession(session);
      return err;
    } catch (e) {
      return (e as Error).message;
    }
  }

  const handleLogin = (email: string, password: string) =>
    authenticate(() => loginRequest(email, password));
  const handleRegister = (email: string, username: string, password: string) =>
    authenticate(() => register(email, username, password));

  function logout() {
    clearSession();
    loggingOut.current = true;
    socket.disconnect();
  }

  function leaveGame() {
    socket.emit("leave_game");
    setView(null);
  }

  return (
    <>
      <header className="topbar">
        <span className="brand">
          <span className="brand-discs"><i className="red" /><i className="yellow" /></span>
          Connect 4
        </span>
        {player && (
          <span className="topbar-right">
            <span className="who">{player.name}</span>
            <button className="linkbtn" onClick={logout}>Log out</button>
          </span>
        )}
      </header>
      <main>
        {!player ? (
          <Landing onLogin={handleLogin} onRegister={handleRegister} />
        ) : view ? (
          <Game view={view} onLeave={leaveGame} />
        ) : (
          <Lobby name={player.name} queued={queued} />
        )}
      </main>
      {toast && <div className="toast" role="alert">{toast}</div>}
    </>
  );
}