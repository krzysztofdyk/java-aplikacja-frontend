import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Alert, Button, Grid, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { errorMessage } from '../api/client';
import { files, transfersApi } from '../api/endpoints';
import type { Transfer } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { useNotify } from '../components/Notifications';
import { TransferAmount } from '../components/transfers';
import { Details, DownloadButton, PageHeader, QueryView, Section } from '../components/ui';
import { dateTime, fullName } from '../lib/format';
import { useRefresh } from '../lib/useRefresh';

export default function TransferPage() {
  const id = Number(useParams().id);
  const me = useMe();
  const query = useQuery({ queryKey: ['transfer', id], queryFn: () => transfersApi.byId(id) });
  return (
    <>
      <Button size="small" startIcon={<ArrowBackRounded />} component={Link} to="/przelewy" sx={{ mb: 1.5 }}>Przelewy</Button>
      <QueryView query={query}>
        {(transfer) => (
          <>
            <PageHeader title={`Przelew nr ${transfer.id}`} description={dateTime(transfer.createdAt)}
              actions={<DownloadButton variant="contained" url={files.transferConfirmation(id)} fallbackName="potwierdzenie.docx">Potwierdzenie w Wordzie</DownloadButton>} />
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Section>
                  <TransferAmount transfer={transfer} large />
                  <Typography color="text.secondary" sx={{ mb: 3, overflowWrap: 'anywhere' }}>{transfer.title || 'Bez tytułu'}</Typography>
                  <Details items={[
                    ['Nadawca', `${fullName(transfer.fromAccount)} (konto ${transfer.fromAccountId})`],
                    ['Odbiorca', `${fullName(transfer.toAccount)} (konto ${transfer.toAccountId})`],
                    ['Data', dateTime(transfer.createdAt)],
                  ]} />
                </Section>
              </Grid>
              {transfer.fromAccountId === me.id && <Grid size={{ xs: 12, md: 5 }}><TitleForm key={transfer.title} transfer={transfer} /></Grid>}
            </Grid>
          </>
        )}
      </QueryView>
    </>
  );
}

function TitleForm({ transfer }: { transfer: Transfer }) {
  const [title, setTitle] = useState(transfer.title ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const notify = useNotify();
  const refresh = useRefresh();
  const save = async () => {
    setBusy(true);
    setProblem('');
    try {
      await transfersApi.updateTitle(transfer.id, title.trim());
      notify.success('Tytuł został zmieniony.');
      await refresh();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="Zmień tytuł">
      <Stack component="form" spacing={2} onSubmit={(event) => { event.preventDefault(); void save(); }}>
        {problem && <Alert severity="error">{problem}</Alert>}
        <TextField label="Tytuł" value={title} onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 255 } }}
          helperText="Kwoty i odbiorcy nie można zmienić." />
        <Button type="submit" variant="outlined" sx={{ alignSelf: 'flex-start' }} loading={busy} disabled={!title.trim() || title.trim() === transfer.title}>Zapisz tytuł</Button>
      </Stack>
    </Section>
  );
}
