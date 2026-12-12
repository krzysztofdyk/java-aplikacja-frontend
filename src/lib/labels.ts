import type { AccountRole, AccountStatus, BalanceOperationType, KeyStatus } from '../api/types';

export const roleLabels: Record<AccountRole, string> = { Technican: 'Technik', HR: 'HR', Admin: 'Administrator' };
export const keyStatusLabels: Record<KeyStatus, string> = { Active: 'Aktywne', Inactive: 'Nieaktywne' };
export const accountStatusLabels: Record<AccountStatus, string> = {
  Candidate: 'Kandydat', Pending: 'W trakcie', Employee: 'Pracownik', Former: 'Były pracownik',
};
export const operationLabels: Record<BalanceOperationType, string> = {
  OPENING: 'Saldo początkowe', TRANSFER_OUT: 'Przelew wychodzący', TRANSFER_IN: 'Przelew przychodzący',
  ADMIN_ADJUSTMENT: 'Korekta administratora',
};
