import { zodResolver } from '@hookform/resolvers/zod';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Alert, Box, Button, InputAdornment, Stack, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { ApiError, errorMessage } from '../api/client';
import { accountsApi, transfersApi } from '../api/endpoints';
import type { AccountSummary, TransferInput } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { FormField, showFieldErrors } from '../components/FormField';
import { useNotify } from '../components/Notifications';
import { PersonAvatar } from '../components/SecureImage';
import { Details, PageHeader, Section } from '../components/ui';
import { parseAmount } from '../lib/amount';
import { fullName, money } from '../lib/format';
import { useRefresh } from '../lib/useRefresh';

/** A transfer ready to be sent. The key belongs to exactly this content, so sending it again is safe. */
interface Prepared { input: TransferInput; receiver: AccountSummary; key: string }

const schemaFor = (currency: string) => z.object({
  login: z.string().trim().min(1, 'Podaj login odbiorcy'),
  amount: z.string().refine((text) => parseAmount(text, currency) !== null, 'Podaj kwotę większą od zera, na przykład 25,50'),
  title: z.string().trim().min(1, 'Podaj tytuł').max(255, 'Najwyżej 255 znaków'),
});

export default function NewTransferPage() {
  const me = useMe();
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(schemaFor(me.currency)),
    defaultValues: { login: '', amount: '', title: '' },
  });

  const prepare = handleSubmit(async (values) => {
    setProblem('');
    try {
      const receiver = await accountsApi.lookup(values.login);
      if (receiver.id === me.id) return setError('login', { message: 'Nie możesz wysłać przelewu na własne konto' });
      if (receiver.currency !== me.currency) {
        return setError('login', { message: `Konto odbiorcy jest w walucie ${receiver.currency}, a Twoje w ${me.currency}` });
      }
      const input = { title: values.title, amount: parseAmount(values.amount, me.currency)!, currency: me.currency, toAccountId: receiver.id };
      setPrepared({ input, receiver, key: crypto.randomUUID() });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) setError('login', { message: 'Nie ma aktywnego konta o takim loginie' });
      else setProblem(showFieldErrors(error, setError, []));
    }
  });

  return (
    <Box sx={{ maxWidth: 560, mx: 'auto' }}>
      <Button size="small" startIcon={<ArrowBackRounded />} component={Link} to="/przelewy" sx={{ mb: 1.5 }}>Przelewy</Button>
      <PageHeader title="Nowy przelew" description={`Dostępne środki: ${money(me.balance, me.currency)}`} />
      {prepared ? <Confirmation prepared={prepared} onBack={() => setPrepared(null)} /> : (
        <Section>
          <Stack component="form" spacing={2.5} onSubmit={(event) => void prepare(event)} noValidate>
            {problem && <Alert severity="error">{problem}</Alert>}
            <FormField name="login" control={control} label="Login odbiorcy" autoFocus autoComplete="off" helperText="Wpisz dokładny login. Nazwisko sprawdzisz w następnym kroku." />
            <FormField name="amount" control={control} label="Kwota" autoComplete="off"
              slotProps={{ htmlInput: { inputMode: 'decimal' }, input: { endAdornment: <InputAdornment position="end">{me.currency}</InputAdornment> } }} />
            <FormField name="title" control={control} label="Tytuł" autoComplete="off" />
            <Button type="submit" variant="contained" size="large" loading={formState.isSubmitting}>Dalej</Button>
          </Stack>
        </Section>
      )}
    </Box>
  );
}

function Confirmation({ prepared: { input, receiver, key }, onBack }: { prepared: Prepared; onBack: () => void }) {
  const me = useMe();
  const navigate = useNavigate();
  const notify = useNotify();
  const refresh = useRefresh();
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  // No answer, or a server error: the money may have been sent. A new key could then send it twice.
  const [unsure, setUnsure] = useState(false);

  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem('');
    try {
      const transfer = await transfersApi.create(me.id, input, key);
      notify.success('Przelew został wysłany.');
      void refresh();
      void navigate(`/przelewy/${transfer.id}`, { replace: true });
    } catch (error) {
      setProblem(errorMessage(error));
      setUnsure(error instanceof ApiError && (error.status === 0 || error.status >= 500));
      setBusy(false);
      sending.current = false;
    }
  };

  return (
    <Section title="Sprawdź i potwierdź">
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <PersonAvatar person={receiver} size={48} />
          <div>
            <Typography sx={{ fontWeight: 700 }}>{fullName(receiver)}</Typography>
            <Typography variant="body2" color="text.secondary">Konto nr {receiver.id}</Typography>
          </div>
        </Stack>
        <Details items={[['Kwota', money(Number(input.amount), input.currency)], ['Tytuł', input.title], ['Z konta', `${fullName(me)} (konto ${me.id})`]]} />
        {problem && (
          <Alert severity={unsure ? 'warning' : 'error'}>
            {problem}{unsure && ' Nie wiadomo, czy przelew dotarł do serwera. Możesz bezpiecznie wysłać go ponownie: nie zostanie wykonany drugi raz.'}
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary">Wysłanego przelewu nie można cofnąć.</Typography>
        <Stack direction="row" spacing={1.5}>
          <Button variant="contained" size="large" loading={busy} onClick={() => void send()}>{unsure ? 'Wyślij ponownie' : 'Wyślij przelew'}</Button>
          <Button color="inherit" disabled={busy || unsure} onClick={onBack}>Popraw dane</Button>
        </Stack>
      </Stack>
    </Section>
  );
}
