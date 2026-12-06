import { randomUUID } from "crypto";
import { Pool } from "pg";
import { newRatings, type PlayerRecord } from "@connect4/game-core";
import type { GameRecord, Store, UserRecord } from "./store";

export class PgStore implements Store {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined,
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS players (
        key     TEXT PRIMARY KEY,           -- lowercase name
        name    TEXT NOT NULL,
        rating  INTEGER NOT NULL DEFAULT 1200,
        wins    INTEGER NOT NULL DEFAULT 0,
        losses  INTEGER NOT NULL DEFAULT 0,
        draws   INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS games (
        id          UUID PRIMARY KEY,
        player1     TEXT NOT NULL,
        player2     TEXT NOT NULL,
        vs_ai       BOOLEAN NOT NULL,
        difficulty  TEXT,
        winner      SMALLINT,               -- 1, 2, or NULL for a draw
        moves       SMALLINT[] NOT NULL,
        finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS players_rating_idx ON players (rating DESC);
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            UUID PRIMARY KEY,
        email         TEXT NOT NULL UNIQUE,      -- stored lowercase
        username      TEXT NOT NULL,
        username_key  TEXT NOT NULL UNIQUE,      -- lowercase, matches players.key
        password_hash TEXT NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  }

  async getOrCreate(name: string): Promise<PlayerRecord> {
    await this.pool.query(
      "INSERT INTO players (key, name) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
      [name.toLowerCase(), name]
    );
    const { rows } = await this.pool.query(
      "SELECT name, rating, wins, losses, draws FROM players WHERE key = $1",
      [name.toLowerCase()]
    );
    return rows[0];
  }

  async leaderboard(limit = 10): Promise<PlayerRecord[]> {
    const { rows } = await this.pool.query(
      "SELECT name, rating, wins, losses, draws FROM players ORDER BY rating DESC, name LIMIT $1",
      [limit]
    );
    return rows;
  }

  /** Runs in one transaction with row locks, so two games ending at once can't corrupt ratings. */
  async applyResult(nameA: string, nameB: string, scoreA: 0 | 0.5 | 1) {
    const keyA = nameA.toLowerCase();
    const keyB = nameB.toLowerCase();
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      for (const [k, n] of [[keyA, nameA], [keyB, nameB]]) {
        await client.query(
          "INSERT INTO players (key, name) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
          [k, n]
        );
      }
      const { rows } = await client.query(
        "SELECT key, rating FROM players WHERE key = ANY($1) ORDER BY key FOR UPDATE",
        [[keyA, keyB]]
      );
      const rating = (k: string) => rows.find((r) => r.key === k)!.rating as number;
      const r = newRatings(rating(keyA), rating(keyB), scoreA);

      const col = (s: number, win: boolean) => (s === 0.5 ? "draws" : win ? "wins" : "losses");
      await client.query(
        `UPDATE players SET rating = $2, ${col(scoreA, scoreA === 1)} = ${col(scoreA, scoreA === 1)} + 1 WHERE key = $1`,
        [keyA, r.a]
      );
      await client.query(
        `UPDATE players SET rating = $2, ${col(scoreA, scoreA === 0)} = ${col(scoreA, scoreA === 0)} + 1 WHERE key = $1`,
        [keyB, r.b]
      );
      await client.query("COMMIT");
      return { deltaA: r.deltaA, deltaB: r.deltaB };
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }

  async saveGame(g: GameRecord): Promise<void> {
    await this.pool.query(
      `INSERT INTO games (id, player1, player2, vs_ai, difficulty, winner, moves)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [g.id, g.player1, g.player2, g.vsAI, g.difficulty, g.winner, g.moves]
    );
  }

  async createUser(email: string, username: string, passwordHash: string): Promise<UserRecord> {
    const id = randomUUID();
    try {
      await this.pool.query(
        "INSERT INTO users (id, email, username, username_key, password_hash) VALUES ($1, $2, $3, $4, $5)",
        [id, email.toLowerCase(), username, username.toLowerCase(), passwordHash]
      );
    } catch (e: any) {
      if (e.code === "23505") {
        throw new Error(String(e.constraint).includes("email") ? "EMAIL_TAKEN" : "NAME_TAKEN");
      }
      throw e;
    }
    return { id, email: email.toLowerCase(), username, passwordHash };
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await this.pool.query(
      'SELECT id, email, username, password_hash AS "passwordHash" FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    return rows[0] ?? null;
  }
}