import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/** After a change everything shown is read again: one transfer changes balances, histories and totals at once. */
export function useRefresh() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries(), [queryClient]);
}
