import { zodResolver } from '@hookform/resolvers/zod';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import PhotoCameraRounded from '@mui/icons-material/PhotoCameraRounded';
import { Alert, Button, Grid, Stack, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client';
import { accountsApi, imagesApi } from '../api/endpoints';
import type { Account, BalanceOperation } from '../api/types';
import { dateTime, fullName, money } from '../lib/format';
import { operationLabels } from '../lib/labels';
import { profileSchema } from '../lib/schemas';
import { useRefresh } from '../lib/useRefresh';
import { DataTable, type Column } from './DataTable';
import { FormField, showFieldErrors } from './FormField';
import { useNotify } from './Notifications';
import { PersonAvatar } from './SecureImage';
import { ConfirmDialog } from './ui';

// Used both by the own profile and by the administrator's page of an account.

export function ProfileForm({ account }: { account: Account }) {
  const notify = useNotify();
  const refresh = useRefresh();
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState, setError, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: account.firstName, lastName: account.lastName, email: account.email ?? '', city: account.city ?? '' },
  });
  const submit = handleSubmit(async (values) => {
    setProblem('');
    try {
      const saved = await accountsApi.update(account.id, values);
      reset({ firstName: saved.firstName, lastName: saved.lastName, email: saved.email ?? '', city: saved.city ?? '' });
      notify.success('Dane zostały zapisane.');
      await refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setError('email', { message: error.message });
      else setProblem(showFieldErrors(error, setError, ['firstName', 'lastName', 'email', 'city']));
    }
  });
  return (
    <Grid container component="form" spacing={2} onSubmit={(event) => void submit(event)} noValidate>
      {problem && <Grid size={12}><Alert severity="error">{problem}</Alert></Grid>}
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="firstName" control={control} label="Imię" /></Grid>
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="lastName" control={control} label="Nazwisko" /></Grid>
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="email" control={control} label="Email" type="email" /></Grid>
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="city" control={control} label="Miasto" /></Grid>
      <Grid size={12}><Button type="submit" variant="contained" disabled={!formState.isDirty} loading={formState.isSubmitting}>Zapisz zmiany</Button></Grid>
    </Grid>
  );
}

const MAX_FILE = 5 * 1024 * 1024;

export function PhotoEditor({ account }: { account: Account }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const notify = useNotify();
  const refresh = useRefresh();

  const upload = async (file: File) => {
    if (file.size > MAX_FILE) return notify.error(new ApiError('Plik jest za duży. Limit to 5 MB.', 413));
    setBusy(true);
    try {
      await imagesApi.upload(account.id, file);
      notify.success('Zdjęcie zostało zapisane.');
      await refresh();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
      <PersonAvatar person={account} imageId={account.imageId} size={88} />
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button size="small" variant="outlined" startIcon={<PhotoCameraRounded />} loading={busy} loadingPosition="start" onClick={() => input.current?.click()}>
            {account.imageId ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
          </Button>
          {account.imageId && <Button size="small" color="error" startIcon={<DeleteRounded />} onClick={() => setDeleting(true)}>Usuń</Button>}
        </Stack>
        <Typography variant="caption" color="text.secondary">JPEG, PNG lub GIF, do 5 MB</Typography>
      </Stack>
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/gif" data-testid="photo"
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} />
      {deleting && account.imageId && (
        <ConfirmDialog danger title="Usunąć zdjęcie?" text={`Zdjęcie konta ${fullName(account)} zostanie usunięte.`} confirmLabel="Usuń zdjęcie"
          onClose={() => setDeleting(false)}
          onConfirm={async () => { await imagesApi.remove(account.imageId!); notify.success('Zdjęcie zostało usunięte.'); await refresh(); }} />
      )}
    </Stack>
  );
}

const operationColumns: Column<BalanceOperation>[] = [
  { id: 'date', label: 'Data', value: (row) => row.performedAt, render: (row) => dateTime(row.performedAt) },
  { id: 'type', label: 'Operacja', from: 'sm', value: (row) => operationLabels[row.type], render: (row) => operationLabels[row.type] },
  {
    id: 'amount', label: 'Kwota', align: 'right', value: (row) => row.amount,
    render: (row) => (
      <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap', color: row.amount > 0 ? 'success.main' : 'text.primary' }}>
        {row.amount > 0 ? '+' : ''}{money(row.amount, row.currency)}
      </Typography>
    ),
  },
  { id: 'after', label: 'Saldo po operacji', align: 'right', render: (row) => <span style={{ whiteSpace: 'nowrap' }}>{money(row.balanceAfter, row.currency)}</span> },
];

export const BalanceHistory = ({ operations, onTransfer }: { operations: BalanceOperation[]; onTransfer: (id: number) => void }) => (
  <DataTable rows={operations} columns={operationColumns} empty="Saldo jeszcze się nie zmieniało." initialSort={{ id: 'date', direction: 'desc' }}
    onRowClick={(row) => row.transferId && onTransfer(row.transferId)} />
);
