import axios, { AxiosError } from 'axios';
import { getSession, notifySessionExpired } from '../auth/session';
import { translate } from './messages';
import type { ApiErrorBody } from './types';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

export const http = axios.create({ baseURL: API_URL, timeout: 30_000 });

/** The only kind of error the rest of the application has to know. `status` is 0 when there was no answer. */
export class ApiError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

http.interceptors.request.use((config) => {
  const token = getSession()?.token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (axios.isCancel(error)) throw error;
    const failure = await toApiError(error);
    const sentToken = error instanceof AxiosError && error.config?.headers.get('Authorization');
    // An answer to a request of a previous session must not end the present one.
    if (failure.status === 401 && sentToken && sentToken === `Bearer ${getSession()?.token}`) notifySessionExpired();
    throw failure;
  },
);

const DEFAULTS: Record<number, string> = {
  401: 'Musisz się zalogować.',
  403: 'Nie masz uprawnień do tej operacji.',
  404: 'Nie znaleziono danych.',
  409: 'Operacja jest sprzeczna z obecnym stanem danych.',
  413: 'Plik jest za duży. Limit to 5 MB.',
  415: 'Nieobsługiwany typ pliku.',
};

async function toApiError(error: unknown): Promise<ApiError> {
  if (!(error instanceof AxiosError) || !error.response) {
    const text = error instanceof AxiosError && error.code === 'ECONNABORTED'
      ? 'Serwer nie odpowiedział na czas.'
      : 'Brak połączenia z serwerem. Sprawdź, czy backend działa.';
    return new ApiError(text, 0);
  }
  const { status, headers } = error.response;
  const body = await readBody(error.response.data);
  let message = body?.message ? translate(body.message) : (DEFAULTS[status] ?? 'Nie udało się wykonać operacji.');
  const retryAfter = Number(headers['retry-after']);
  if (status === 429 && retryAfter > 0) message += ` Spróbuj ponownie za ${Math.ceil(retryAfter / 60)} min.`;

  const fields = Object.fromEntries(Object.entries(body?.errors ?? {}).map(([name, text]) => [name, translate(text)]));
  return new ApiError(message, status, fields);
}

/** Downloads ask for a blob, so their errors come as a blob too. */
async function readBody(data: unknown): Promise<Partial<ApiErrorBody> | null> {
  try {
    const value: unknown = data instanceof Blob ? JSON.parse(await data.text()) : data;
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Wystąpił nieoczekiwany błąd.';
}
