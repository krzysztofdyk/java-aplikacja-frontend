import DownloadRounded from '@mui/icons-material/DownloadRounded';
import InboxRounded from '@mui/icons-material/InboxRounded';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText,
  DialogTitle, Stack, Typography, type ButtonProps,
} from '@mui/material';
import type { UseQueryResult } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { errorMessage } from '../api/client';
import { downloadFile } from '../api/download';
import type { AccountRole, KeyStatus } from '../api/types';
import { keyStatusLabels, roleLabels } from '../lib/labels';
import { useNotify } from './Notifications';

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
      <Box>
        <Typography variant="h4" component="h1">{title}</Typography>
        {description && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{description}</Typography>}
      </Box>
      {actions && <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', flexShrink: 0 }}>{actions}</Stack>}
    </Stack>
  );
}

export function Section({ title, action, children, flush }: { title?: string; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <Card sx={{ height: '100%' }}>
      {title && (
        <Stack direction="row" sx={{ px: 3, pt: 2.5, pb: flush ? 2 : 0, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" component="h2">{title}</Typography>
          {action && <Box sx={{ mr: -1.5, flexShrink: 0 }}>{action}</Box>}
        </Stack>
      )}
      {flush ? children : <CardContent sx={title ? { pt: 2 } : undefined}>{children}</CardContent>}
    </Card>
  );
}

/** Shows the waiting, error and ready state of a query in the same way everywhere. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void query.refetch()}>Ponów</Button>}>
          {errorMessage(query.error)}
        </Alert>
      </Box>
    );
  }
  return <Box sx={{ display: 'grid', placeItems: 'center', p: 6 }}><CircularProgress aria-label="Wczytywanie" /></Box>;
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: 'center', py: 5, px: 3, color: 'text.secondary', textAlign: 'center' }}>
      <InboxRounded sx={{ fontSize: 38, opacity: 0.45 }} />
      <Typography>{text}</Typography>
      {action}
    </Stack>
  );
}

export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(110px, auto) 1fr', columnGap: 3, rowGap: 1.5 }}>
      {items.map(([label, value]) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere', minWidth: 0 }}>{value ?? '—'}</Typography>
        </Box>
      ))}
    </Box>
  );
}

export const StatusChip = ({ status }: { status: KeyStatus }) =>
  <Chip size="small" variant="outlined" color={status === 'Active' ? 'success' : 'default'} label={keyStatusLabels[status]} />;

export const RoleChip = ({ role }: { role: AccountRole }) =>
  <Chip size="small" color={role === 'Admin' ? 'primary' : 'default'} label={roleLabels[role]} />;

export function DownloadButton({ url, fallbackName, children, ...props }: { url: string; fallbackName: string } & ButtonProps) {
  const [busy, setBusy] = useState(false);
  const notify = useNotify();
  const download = async () => {
    setBusy(true);
    try {
      notify.success(`Pobrano plik ${await downloadFile(url, fallbackName)}`);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  };
  return <Button startIcon={<DownloadRounded />} {...props} loading={busy} loadingPosition="start" onClick={() => void download()}>{children}</Button>;
}

interface ConfirmProps {
  title: string;
  text: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Closes by itself after success; an error is shown inside. */
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}

/** Rendered only while it is needed: {item && <ConfirmDialog ... />}. */
export function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onClose }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const running = useRef(false);
  const confirm = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setProblem('');
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setProblem(errorMessage(error));
      setBusy(false);
      running.current = false;
    }
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{text}</DialogContentText>
        {problem && <Alert severity="error" sx={{ mt: 2 }}>{problem}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={busy}>Anuluj</Button>
        <Button variant="contained" color={danger ? 'error' : 'primary'} loading={busy} onClick={() => void confirm()}>{confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  );
}
