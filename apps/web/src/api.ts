
const API =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV
    ? "http://localhost:3001"
    : "https://connect4-my1u.onrender.com");

export interface AuthResult {
  token: string;
  username: string;
}

async function post(
  path: string,
  body: object
): Promise<AuthResult> {
  let res: Response;

  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Can't reach the game server. Please try again."
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error ?? "Something went wrong");
  }

  return data as AuthResult;
}

export const register = (
  email: string,
  username: string,
  password: string
) =>
  post("/auth/register", {
    email,
    username,
    password,
  });

export const loginRequest = (
  email: string,
  password: string
) =>
  post("/auth/login", {
    email,
    password,
  });

const KEY = "connect4.session";

export function saveSession(s: AuthResult) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage unavailable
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
    // Ignore storage errors
  }
}
