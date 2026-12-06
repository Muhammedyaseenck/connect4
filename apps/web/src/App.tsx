import { useEffect, useState } from "react";
import type { PlayerRecord, RoomView } from "@connect4/game-core";
import { socket } from "./socket";
import Landing from "./components/Landing";
import Lobby from "./components/Lobby";
import Game from "./components/Game";

export default function App() {
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [queued, setQueued] = useState(false);
  const [toast, setToast] = useState("");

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
      say("Lost connection to the server. Enter your name to reconnect.");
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

  /** Resolves to an error message, or null when joined. */
  function login(name: string): Promise<string | null> {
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
        {player && <span className="who">{player.name}</span>}
      </header>
      <main>
        {!player ? (
          <Landing onJoin={login} />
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