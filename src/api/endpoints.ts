import { http } from './client';
import type {
  Account, AccountRole, AccountSummary, BalanceOperation, CurrencySummary, DateRange, House, HouseInput, ImageInfo,
  KeyStatus, LoginResponse, ProfileInput, RegistrationInput, Reservation, Transfer, TransferInput, XmlInfo,
} from './types';

const get = async <T>(url: string, params?: object) => (await http.get<T>(url, { params })).data;
const post = async <T>(url: string, body?: unknown) => (await http.post<T>(url, body)).data;
const put = async <T>(url: string, body?: unknown) => (await http.put<T>(url, body)).data;
const remove = async (url: string) => { await http.delete(url); };

export const authApi = {
  login: (login: string, password: string) => post<LoginResponse>('/authenticate', { login, password }),
  register: (input: RegistrationInput) => post<Account>('/api/accounts', input),
  changePassword: (currentPassword: string, newPassword: string) =>
    put<void>('/api/accounts/me/password', { currentPassword, newPassword }),
};

export const accountsApi = {
  me: () => get<Account>('/api/accounts/me'),
  list: () => get<Account[]>('/api/accounts'),
  byId: (id: number) => get<Account>(`/api/accounts/id/${id}`),
  lookup: (login: string) => get<AccountSummary>('/api/accounts/lookup', { login }),
  balanceOperations: (id: number) => get<BalanceOperation[]>(`/api/accounts/${id}/balance-operations`),
  update: (id: number, input: ProfileInput) => put<Account>(`/api/accounts/${id}`, input),
  deactivate: (id: number) => remove(`/api/accounts/${id}`),
};

export const adminApi = {
  // The body is a JSON text, so it needs its own quotes and content type.
  setRole: async (id: number, role: AccountRole) =>
    (await http.put<Account>(`/api/accounts/admin/${id}/role`, JSON.stringify(role), {
      headers: { 'Content-Type': 'application/json' },
    })).data,
  setStatus: (id: number, status: KeyStatus) => put<Account>(`/api/accounts/admin/${id}/status/${status}`),
  adjustBalance: (id: number, money: string) => put<Account>(`/api/accounts/admin/${id}/balance`, { money }),
};

export const transfersApi = {
  list: () => get<Transfer[]>('/api/transfers'),
  byId: (id: number) => get<Transfer>(`/api/transfers/${id}`),
  summary: () => get<CurrencySummary[]>('/api/transfers/summary'),
  /** Repeated with the same key, the backend returns the first transfer and moves no money again. */
  create: async (senderId: number, input: TransferInput, idempotencyKey: string) =>
    (await http.post<Transfer>(`/api/transfers/${senderId}`, input, {
      headers: { 'Idempotency-Key': idempotencyKey },
    })).data,
  updateTitle: (id: number, title: string) => put<Transfer>(`/api/transfers/${id}`, { title }),
};

export const housesApi = {
  list: () => get<House[]>('/api/houses'),
  byId: (id: number) => get<House>(`/api/houses/${id}`),
  reservedDates: (id: number) => get<DateRange[]>(`/api/houses/${id}/reserved-dates`),
  create: (input: HouseInput) => post<House>('/api/houses', input),
  update: (id: number, input: HouseInput) => put<House>(`/api/houses/${id}`, input),
  remove: (id: number) => remove(`/api/houses/${id}`),
};

export const reservationsApi = {
  list: () => get<Reservation[]>('/api/reservations'),
  create: (accountId: number, houseId: number, dates: DateRange) =>
    post<Reservation>(`/api/reservations/${accountId}/${houseId}`, dates),
  update: (id: number, dates: DateRange) => put<Reservation>(`/api/reservations/${id}`, dates),
  remove: (id: number) => remove(`/api/reservations/${id}`),
};

const upload = <T>(url: string, field: string, file: File) => {
  const form = new FormData();
  form.append(field, file);
  return post<T>(url, form);
};

export const imagesApi = {
  list: () => get<ImageInfo[]>('/api/images'),
  upload: (accountId: number, file: File) => upload<ImageInfo>(`/api/images/upload/${accountId}`, 'image', file),
  content: async (id: number) =>
    (await http.get<Blob>(`/api/images/download/${id}`, { responseType: 'blob' })).data,
  remove: (id: number) => remove(`/api/images/${id}`),
};

export const xmlApi = {
  list: () => get<XmlInfo[]>('/api/xml'),
  upload: (file: File) => upload<XmlInfo>('/api/xml/upload', 'xml', file),
  asJson: (id: number) => get<unknown>(`/api/xml/json/${id}`),
  remove: (id: number) => remove(`/api/xml/${id}`),
};

/** Addresses of files for useDownload. */
export const files = {
  accountsExcel: '/api/accounts/xlsx',
  transferConfirmation: (id: number) => `/api/accounts/transfers-history/${id}`,
  accountTransfers: (id: number) => `/api/accounts/accounts-history/${id}`,
  profile: (id: number) => `/api/accounts/profile/${id}`,
  image: (id: number) => `/api/images/download/${id}`,
  xml: (id: number) => `/api/xml/download/${id}`,
};
