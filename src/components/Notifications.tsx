import { Alert, Snackbar } from '@mui/material';
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import { errorMessage } from '../api/client';

interface Notice { id: number; text: string; severity: 'success' | 'error' }
interface Notify {
  success: (text: string) => void;
  /** Takes whatever was thrown and shows a readable text. */
  error: (error: unknown) => void;
}

const NotifyContext = createContext<Notify | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const show = useCallback((severity: Notice['severity'], text: string) => {
    setNotice({ id: Date.now(), severity, text });
    setOpen(true);
  }, []);
  const notify = useMemo<Notify>(() => ({
    success: (text) => show('success', text),
    error: (error) => show('error', errorMessage(error)),
  }), [show]);

  return (
    <NotifyContext value={notify}>
      {children}
      <Snackbar key={notice?.id} open={open} autoHideDuration={notice?.severity === 'error' ? 8000 : 4500}
        onClose={(_, reason) => reason !== 'clickaway' && setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={notice?.severity} variant="filled" onClose={() => setOpen(false)}>{notice?.text}</Alert>
      </Snackbar>
    </NotifyContext>
  );
}

export function useNotify(): Notify {
  const notify = use(NotifyContext);
  if (!notify) throw new Error('useNotify needs NotificationProvider');
  return notify;
}
