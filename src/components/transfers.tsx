import CallMadeRounded from '@mui/icons-material/CallMadeRounded';
import CallReceivedRounded from '@mui/icons-material/CallReceivedRounded';
import SwapHorizRounded from '@mui/icons-material/SwapHorizRounded';
import { Avatar, Typography } from '@mui/material';
import type { Transfer } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { fullName, money } from '../lib/format';

export type Direction = 'in' | 'out' | 'other';

export const directionOf = (transfer: Transfer, accountId: number): Direction =>
  transfer.fromAccountId === accountId ? 'out' : transfer.toAccountId === accountId ? 'in' : 'other';

export function DirectionIcon({ transfer }: { transfer: Transfer }) {
  const direction = directionOf(transfer, useMe().id);
  const [icon, background, color, label] = {
    in: [<CallReceivedRounded />, '#dcf3e4', 'success.main', 'Przychodzący'] as const,
    out: [<CallMadeRounded />, '#fbeee0', 'warning.main', 'Wychodzący'] as const,
    other: [<SwapHorizRounded />, '#e9eeef', 'text.secondary', 'Między innymi kontami'] as const,
  }[direction];
  return <Avatar variant="rounded" title={label} sx={{ width: 36, height: 36, borderRadius: 2.5, bgcolor: background, color, '& svg': { fontSize: 19 } }}>{icon}</Avatar>;
}

/** The other side of the transfer; both sides when the viewer is neither. */
export function partyText(transfer: Transfer, accountId: number): string {
  const direction = directionOf(transfer, accountId);
  if (direction === 'out') return fullName(transfer.toAccount);
  if (direction === 'in') return fullName(transfer.fromAccount);
  return `${fullName(transfer.fromAccount)} → ${fullName(transfer.toAccount)}`;
}

/** Amount with a sign from the point of view of the logged-in account. */
export function TransferAmount({ transfer, large }: { transfer: Transfer; large?: boolean }) {
  const direction = directionOf(transfer, useMe().id);
  const sign = direction === 'in' ? '+' : direction === 'out' ? '−' : '';
  return (
    <Typography component="span" variant={large ? 'h4' : 'body2'}
      sx={{ fontWeight: 700, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: direction === 'in' ? 'success.main' : 'text.primary' }}>
      {sign}{money(transfer.amount, transfer.currency)}
    </Typography>
  );
}
