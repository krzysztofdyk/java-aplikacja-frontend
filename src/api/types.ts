// Shapes of the backend, as described at http://localhost:8080/v3/api-docs.

export type Role = 'USER' | 'ADMIN';
export type KeyStatus = 'Active' | 'Inactive';
/** "Technican" is spelled like this by the backend. */
export type AccountRole = 'Technican' | 'HR' | 'Admin';
export type AccountStatus = 'Candidate' | 'Pending' | 'Employee' | 'Former';
export type BalanceOperationType = 'OPENING' | 'TRANSFER_OUT' | 'TRANSFER_IN' | 'ADMIN_ADJUSTMENT';

export interface LoginResponse {
  loginJava: string;
  token: string;
  expiresAt: string;
  role: Role;
}

export interface Account {
  id: number;
  login: string;
  imageId: number | null;
  keyStatus: KeyStatus;
  firstName: string;
  lastName: string;
  email: string | null;
  city: string | null;
  accountStatus: AccountStatus | null;
  accountRole: AccountRole;
  available: boolean | null;
  balance: number;
  currency: string;
  transferIdList: number[];
}

export interface AccountSummary {
  id: number;
  firstName: string;
  lastName: string;
  currency: string;
}

export interface ProfileInput {
  firstName: string;
  lastName: string;
  email: string;
  city: string;
}

export interface RegistrationInput extends ProfileInput {
  login: string;
  password: string;
  currency: string;
}

export interface BalanceOperation {
  id: number;
  type: BalanceOperationType;
  amount: number;
  balanceAfter: number;
  currency: string;
  transferId: number | null;
  performedAt: string;
}

export interface Transfer {
  id: number;
  title: string | null;
  amount: number;
  currency: string;
  fromAccountId: number;
  toAccountId: number;
  fromAccount: AccountSummary;
  toAccount: AccountSummary;
  createdAt: string | null;
}

export interface TransferInput {
  title: string;
  /** Sent as typed (a decimal text), so no digit is lost on the way. */
  amount: string;
  currency: string;
  toAccountId: number;
}

export interface CurrencySummary {
  currency: string;
  total: number;
  count: number;
}

export interface House {
  id: number;
  name: string | null;
  unitPrice: number | null;
  area: number | null;
  description: string | null;
}

export interface HouseInput {
  name: string;
  unitPrice: number;
  area: number | null;
  description: string | null;
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface Reservation extends DateRange {
  id: number;
  totalPrice: number;
  accountId: number;
  houseId: number | null;
  houseName: string | null;
  nights: number;
}

export interface ImageInfo {
  id: number;
  accountId: number;
  imageName: string;
}

export interface XmlInfo {
  id: number;
  name: string;
}

export interface ApiErrorBody {
  status: number;
  message: string;
  errors?: Record<string, string>;
}
