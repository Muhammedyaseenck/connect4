import fs from "fs";
import path from "path";
import { newRatings, type PlayerRecord } from "@connect4/game-core";
import { PgStore } from "./pgStore";

export interface GameRecord {
  id: string;
  player1: string;
  player2: string;
  vsAI: boolean;
  difficulty: string | null;
  winner: 1 | 2 | null; // null = draw
  moves: number[]; // columns, in order played (player 1 moves first)
}

export interface UserRecord {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
}

/** Everything the server needs from persistence. Two implementations below. */
export interface Store {
  init(): Promise<void>;
  getOrCreate(name: string): Promise<PlayerRecord>;
  leaderboard(limit?: number): Promise<PlayerRecord[]>;
  /** scoreA: 1 = A won, 0.5 = draw, 0 = B won. */
  applyResult(nameA: string, nameB: string, scoreA: 0 | 0.5 | 1): Promise<{ deltaA: number; deltaB: number }>;
  saveGame(game: GameRecord): Promise<void>;
  createUser(email: string, username: string, passwordHash: string): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
}

export function createStore(): Store {
  const url = process.env.DATABASE_URL;
  if (url) {
    console.log("Storage: PostgreSQL");
    return new PgStore(url);
  }
  console.log("Storage: JSON file (set DATABASE_URL to use PostgreSQL)");
  return new JsonStore(process.env.DATA_FILE ?? path.join(process.cwd(), "data", "players.json"));
}

/** Zero-setup fallback. No game history, no accounts. */
export class JsonStore implements Store {
  private players: Record<string, PlayerRecord> = {};

  constructor(private file: string) {}

  async init() {
    if (fs.existsSync(this.file)) {
      this.players = JSON.parse(fs.readFileSync(this.file, "utf8"));
    } else {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
    }
  }

  private save() {
    fs.writeFileSync(this.file, JSON.stringify(this.players, null, 2));
  }

  async getOrCreate(name: string): Promise<PlayerRecord> {
    const key = name.toLowerCase();
    if (!this.players[key]) {
      this.players[key] = { name, rating: 1200, wins: 0, losses: 0, draws: 0 };
      this.save();
    }
    return this.players[key];
  }

  async leaderboard(limit = 10): Promise<PlayerRecord[]> {
    return Object.values(this.players)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, limit);
  }

  async applyResult(nameA: string, nameB: string, scoreA: 0 | 0.5 | 1) {
    const a = await this.getOrCreate(nameA);
    const b = await this.getOrCreate(nameB);
    const r = newRatings(a.rating, b.rating, scoreA);
    a.rating = r.a;
    b.rating = r.b;
    if (scoreA === 1) { a.wins++; b.losses++; }
    else if (scoreA === 0) { b.wins++; a.losses++; }
    else { a.draws++; b.draws++; }
    this.save();
    return { deltaA: r.deltaA, deltaB: r.deltaB };
  }

  async saveGame(): Promise<void> {
    /* not stored in JSON mode */
  }

  async createUser(): Promise<UserRecord> {
    throw new Error("Accounts need PostgreSQL (set DATABASE_URL)");
  }

  async findUserByEmail(): Promise<UserRecord | null> {
    throw new Error("Accounts need PostgreSQL (set DATABASE_URL)");
  }
}