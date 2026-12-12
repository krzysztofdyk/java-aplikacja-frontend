import type { LoginResponse, Role } from '../api/types';

export interface Session {
  token: string;
  login: string;
  role: Role;
  /** Milliseconds since 1970. */
  expiresAt: number;
}

// sessionStorage: survives a refresh, but is gone when the tab is closed and is not shared with other tabs.
const KEY = 'session';
let current: Session | null = read();
let onExpired: () => void = () => undefined;

function read(): Session | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
    return saved && saved.expiresAt > Date.now() ? saved : null;
  } catch {
    return null;
  }
}

export const getSession = () => current;

export function saveSession(response: LoginResponse): Session {
  current = {
    token: response.token,
    login: response.loginJava,
    role: response.role,
    expiresAt: Date.parse(response.expiresAt),
  };
  sessionStorage.setItem(KEY, JSON.stringify(current));
  return current;
}

export function clearSession() {
  current = null;
  sessionStorage.removeItem(KEY);
}

export function setSessionExpiredHandler(handler: () => void) {
  onExpired = handler;
}

export const notifySessionExpired = () => onExpired();
