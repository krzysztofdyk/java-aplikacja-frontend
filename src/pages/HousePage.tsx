import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Alert, Autocomplete, Box, Button, Card, CardContent, Grid, Stack, TextField, Typography } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../api/client';
import { accountsApi, housesApi, reservationsApi } from '../api/endpoints';
import type { Account, DateRange, House } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { HouseCover } from '../components/HouseCover';
import { HouseDialog } from '../components/HouseDialog';
import { useNotify } from '../components/Notifications';
import { readStay, StayFields, type StayDraft } from '../components/StayFields';
import { ConfirmDialog, Details, PageHeader, QueryView, Section } from '../components/ui';
import { dateRange, fullName, wholeNumber } from '../lib/format';
import { useRefresh } from '../lib/useRefresh';

export default function HousePage() {
  const id = Number(useParams().id);
  const { isAdmin } = useMe();
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const house = useQuery({ queryKey: ['house', id], queryFn: () => housesApi.byId(id) });
  const reserved = useQuery({ queryKey: ['house', id, 'reserved'], queryFn: () => housesApi.reservedDates(id) });
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);

  return (
    <>
      <Button size="small" startIcon={<ArrowBackRounded />} component={Link} to="/domy" sx={{ mb: 1.5 }}>Domy</Button>
      <QueryView query={house}>
        {(item) => (
          <>
            <PageHeader title={item.name ?? `Dom nr ${item.id}`} actions={isAdmin && <>
              <Button variant="outlined" onClick={() => setDialog('edit')}>Edytuj</Button>
              <Button color="error" onClick={() => setDialog('delete')}>Usuń</Button>
            </>} />
            <Grid container spacing={2.5} sx={{ alignItems: 'flex-start' }}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Stack spacing={2.5}>
                  <Card>
                    <HouseCover id={item.id} height={180} />
                    <CardContent>
                      <Typography sx={{ mb: 3, overflowWrap: 'anywhere' }}>{item.description || 'Brak opisu.'}</Typography>
                      <Details items={[
                        ['Cena za noc', item.unitPrice === null ? 'Nieustalona' : wholeNumber(item.unitPrice)],
                        ['Powierzchnia', item.area === null ? null : `${wholeNumber(item.area)} m²`],
                      ]} />
                    </CardContent>
                  </Card>
                  <Section title="Zajęte terminy">
                    <QueryView query={reserved}>
                      {(list) => list.length === 0 ? <Typography color="text.secondary">Wszystkie terminy są wolne.</Typography> : (
                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                          {list.map((stay) => <Typography key={stay.startDate} component="li" variant="body2" sx={{ py: 0.4 }}>{dateRange(stay.startDate, stay.endDate)}</Typography>)}
                        </Box>
                      )}
                    </QueryView>
                  </Section>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <QueryView query={reserved}>{(taken) => <ReserveForm house={item} taken={taken} />}</QueryView>
              </Grid>
            </Grid>
            {dialog === 'edit' && <HouseDialog house={item} onClose={() => setDialog(null)} />}
            {dialog === 'delete' && (
              <ConfirmDialog danger title="Usunąć dom?" text={`Dom „${item.name}” zostanie trwale usunięty.`} confirmLabel="Usuń dom" onClose={() => setDialog(null)}
                onConfirm={async () => { await housesApi.remove(item.id); notify.success('Dom został usunięty.'); await navigate('/domy'); void queryClient.invalidateQueries({ queryKey: ['houses'] }); }} />
            )}
          </>
        )}
      </QueryView>
    </>
  );
}

function ReserveForm({ house, taken }: { house: House; taken: DateRange[] }) {
  const me = useMe();
  const navigate = useNavigate();
  const notify = useNotify();
  const refresh = useRefresh();
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountsApi.list, enabled: me.isAdmin });
  const [guest, setGuest] = useState<Account>(me);
  const [draft, setDraft] = useState<StayDraft>({ start: null, end: null });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const stay = readStay(draft, taken);

  const reserve = async () => {
    if (!stay || sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem('');
    try {
      await reservationsApi.create(guest.id, house.id, stay);
      notify.success('Pobyt został zarezerwowany.');
      void refresh();
      void navigate('/rezerwacje');
    } catch (error) {
      setProblem(errorMessage(error));
      void refresh();
      setBusy(false);
      sending.current = false;
    }
  };

  if (house.unitPrice === null) return <Section title="Rezerwacja"><Alert severity="info">Dom nie ma ustalonej ceny, więc nie można go zarezerwować.</Alert></Section>;
  return (
    <Section title="Zarezerwuj pobyt">
      <Stack spacing={2}>
        {problem && <Alert severity="error">{problem}</Alert>}
        {me.isAdmin && (
          <Autocomplete options={accounts.data ?? [me]} value={guest} disableClearable onChange={(_, value) => setGuest(value)}
            getOptionLabel={(account) => `${fullName(account)} (${account.login})`} isOptionEqualToValue={(a, b) => a.id === b.id}
            renderInput={(params) => <TextField {...params} label="Gość" />} />
        )}
        <StayFields draft={draft} onChange={setDraft} taken={taken} price={house.unitPrice} />
        <Button variant="contained" size="large" disabled={!stay} loading={busy} onClick={() => void reserve()}>Zarezerwuj</Button>
      </Stack>
    </Section>
  );
}
