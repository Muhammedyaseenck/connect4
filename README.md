# Connect 4 Online

Real-time multiplayer Connect 4 with ELO matchmaking and a minimax AI opponent.

**Stack:** TypeScript, React + Vite, Node.js, Express, Socket.IO, Vitest, Docker, GitHub Actions.

## Architecture

```
connect4/
├── packages/game-core/     Pure TS: rules, minimax AI, ELO, socket event types
│   └── src/ game.ts  ai.ts  elo.ts  protocol.ts  index.ts  *.test.ts
├── apps/server/            Authoritative game server (Socket.IO)
│   └── src/ index.ts (rooms, matchmaking, AI, forfeit)  store.ts (persistence)
└── apps/web/               React client
    └── src/ App.tsx  socket.ts  components/{Board,Game,Leaderboard}.tsx
```

Key design decisions
- **Server-authoritative:** clients only send "drop in column X". The server validates turn + move with the shared engine.
- **Shared package:** the same `game-core` is used by server, client, and tests; socket events are fully typed end to end.
- **Pure engine:** `applyMove` returns a new state, so the AI can search without side effects.
- **ELO** is applied only to human-vs-human games; bot games are unrated.

## Run it

```bash
npm install
npm test            # engine, AI and ELO tests
npm run dev         # server on :3001, web on :5173
```
Open http://localhost:5173 in two browser windows, pick different names, click "Quick match".

## Deploy
- Server: `docker build -t connect4-server .` then deploy to Fly.io / Railway. Set `CLIENT_ORIGIN` to your frontend URL and mount a volume for `DATA_FILE`.
- Web: deploy `apps/web` to Vercel/Netlify with `VITE_SERVER_URL` set to the server URL (`npm run build -w @connect4/web`).

## Roadmap (what to add next to stand out)
1. PostgreSQL instead of the JSON file (keep the `Store` method names).
2. Real auth (JWT / OAuth) instead of guest names.
3. Reconnect grace period (30s) instead of instant forfeit; Redis for rooms to scale to many servers.
4. Move AI search into a worker thread; add an LLM "coach" that explains your mistakes after a game.
5. Move history + replay page; Playwright end-to-end test with two browsers.
6. Architecture diagram + demo GIF in this README.
