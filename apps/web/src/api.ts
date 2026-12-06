const API = "http://localhost:3001"; // change this when you deploy

export interface AuthResult {
  token: string;
  username: string;
}

async function post(path: string, body: object): Promise<AuthResult> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the game server. Is it running on port 3001?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data as AuthResult;
}

export const register = (email: string, username: string, password: string) =>
  post("/auth/register", { email, username, password });

export const loginRequest = (email: string, password: string) =>
  post("/auth/login", { email, password });

const KEY = "connect4.session";

export function saveSession(s: AuthResult) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked: the user just logs in again next time */
  }
}

export function loadSession(): AuthResult | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AuthResult) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}