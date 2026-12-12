import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Grid, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { accountsApi, authApi, files } from '../api/endpoints';
import { useAuth, useMe } from '../auth/AuthProvider';
import { BalanceHistory, PhotoEditor, ProfileForm } from '../components/account';
import { FormField, showFieldErrors } from '../components/FormField';
import { useNotify } from '../components/Notifications';
import { ConfirmDialog, Details, DownloadButton, PageHeader, QueryView, RoleChip, Section, StatusChip } from '../components/ui';
import { money } from '../lib/format';
import { accountStatusLabels } from '../lib/labels';
import { newPassword } from '../lib/schemas';

export default function ProfilePage() {
  const me = useMe();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [deactivating, setDeactivating] = useState(false);
  const operations = useQuery({ queryKey: ['operations', me.id], queryFn: () => accountsApi.balanceOperations(me.id) });

  return (
    <>
      <PageHeader title="Mój profil" description="Twoje dane, zdjęcie, hasło i historia salda."
        actions={<DownloadButton variant="outlined" url={files.profile(me.id)} fallbackName="profil.docx">Profil w Wordzie</DownloadButton>} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Section title="Dane osobowe">
            <Stack spacing={3}><PhotoEditor account={me} /><ProfileForm account={me} /></Stack>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Section title="Konto">
            <Details items={[
              ['Login', me.login], ['Numer konta', me.id], ['Saldo', money(me.balance, me.currency)], ['Waluta', me.currency],
              ['Rola', <RoleChip role={me.accountRole} />], ['Status', <StatusChip status={me.keyStatus} />],
              ['Stanowisko', me.accountStatus && accountStatusLabels[me.accountStatus]],
            ]} />
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}><Section title="Zmiana hasła"><PasswordForm /></Section></Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Section title="Dezaktywacja konta">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {me.isAdmin ? 'Administrator nie może dezaktywować własnego konta.'
                : 'Po dezaktywacji nie zalogujesz się. Konto może przywrócić tylko administrator.'}
            </Typography>
            {!me.isAdmin && <Button variant="outlined" color="error" onClick={() => setDeactivating(true)}>Dezaktywuj konto</Button>}
          </Section>
        </Grid>
        <Grid size={12}>
          <Section flush title="Historia salda">
            <QueryView query={operations}>{(list) => <BalanceHistory operations={list} onTransfer={(id) => void navigate(`/przelewy/${id}`)} />}</QueryView>
          </Section>
        </Grid>
      </Grid>
      {deactivating && (
        <ConfirmDialog danger title="Dezaktywować konto?" text="Nastąpi wylogowanie i nie zalogujesz się, dopóki administrator nie przywróci konta."
          confirmLabel="Dezaktywuj konto" onClose={() => setDeactivating(false)}
          onConfirm={async () => { await accountsApi.deactivate(me.id); logout(); }} />
      )}
    </>
  );
}

const schema = z.object({ currentPassword: z.string().min(1, 'Podaj obecne hasło'), newPassword, repeated: z.string() })
  .refine((form) => form.newPassword === form.repeated, { path: ['repeated'], message: 'Hasła są różne' });
const empty = { currentPassword: '', newPassword: '', repeated: '' };

function PasswordForm() {
  const notify = useNotify();
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState, setError, reset } = useForm({ resolver: zodResolver(schema), defaultValues: empty });
  const submit = handleSubmit(async (values) => {
    setProblem('');
    try {
      await authApi.changePassword(values.currentPassword, values.newPassword);
      reset(empty);
      notify.success('Hasło zostało zmienione.');
    } catch (error) {
      setProblem(showFieldErrors(error, setError, ['currentPassword', 'newPassword']));
    }
  });
  return (
    <Grid container component="form" spacing={2} onSubmit={(event) => void submit(event)} noValidate>
      {problem && <Grid size={12}><Alert severity="error">{problem}</Alert></Grid>}
      <Grid size={12}><FormField name="currentPassword" control={control} label="Obecne hasło" type="password" autoComplete="current-password" /></Grid>
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="newPassword" control={control} label="Nowe hasło" type="password" autoComplete="new-password" helperText="Co najmniej 8 znaków" /></Grid>
      <Grid size={{ xs: 12, sm: 6 }}><FormField name="repeated" control={control} label="Powtórz nowe hasło" type="password" autoComplete="new-password" /></Grid>
      <Grid size={12}><Button type="submit" variant="contained" loading={formState.isSubmitting}>Zmień hasło</Button></Grid>
    </Grid>
  );
}
