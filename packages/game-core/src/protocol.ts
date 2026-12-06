import type { GameState, Player } from "./game";
import type { Difficulty } from "./ai";

export interface PlayerRecord {
  name: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}

export type LeaderboardEntry = PlayerRecord;

/** What one player sees about their game. */
export interface RoomView {
  roomId: string;
  state: GameState;
  names: Record<Player, string>;
  you: Player;
  vsAI: boolean;
  ratingDelta?: number; // only set once a rated game has finished
}

export interface JoinResult {
  ok: boolean;
  player?: PlayerRecord;
  error?: string;
}

export interface ClientToServerEvents {
  join: (name: string, cb: (res: JoinResult) => void) => void;
  quick_match: () => void;
  cancel_match: () => void;
  play_ai: (difficulty: Difficulty) => void;
  move: (col: number) => void;
  leave_game: () => void;
  get_leaderboard: (cb: (rows: LeaderboardEntry[]) => void) => void;
  get_profile: (cb: (player: PlayerRecord | null) => void) => void;
}

export interface ServerToClientEvents {
  queue_status: (inQueue: boolean) => void;
  game_update: (view: RoomView) => void;
  error_message: (msg: string) => void;
}
