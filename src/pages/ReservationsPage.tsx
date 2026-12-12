import DeleteRounded from '@mui/icons-material/DeleteRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Link, Stack, Tooltip, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { errorMessage } from '../api/client';
import { accountsApi, housesApi, reservationsApi } from '../api/endpoints';
import type { Reservation } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { DataTable, type Column } from '../components/DataTable';
import { useNotify } from '../components/Notifications';
import { readStay, StayFields, type StayDraft } from '../components/StayFields';
import { ConfirmDialog, PageHeader, QueryView, Section } from '../components/ui';
import { dateRange, fullName, nights, wholeNumber } from '../lib/format';
import { withoutOwn } from '../lib/stay';
import { useRefresh } from '../lib/useRefresh';

const today = () => dayjs().format('YYYY-MM-DD');

function StayState({ stay }: { stay: Reservation }) {
  if (stay.endDate <= today()) return <Chip size="small" label="Zakończona" />;
  return stay.startDate <= today() ? <Chip size="small" color="primary" label="Trwa" /> : <Chip size="small" color="info" variant="outlined" label="Nadchodząca" />;
}

export default function ReservationsPage() {
  const { isAdmin } = useMe();
  const notify = useNotify();
  const refresh = useRefresh();
  const reservations = useQuery({ queryKey: ['reservations'], queryFn: reservationsApi.list });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountsApi.list, enabled: isAdmin });
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [cancelling, setCancelling] = useState<Reservation | null>(null);

  const columns = useMemo<Column<Reservation>[]>(() => {
    const guest = (row: Reservation) => {
      const account = accounts.data?.find((item) => item.id === row.accountId);
      return account ? fullName(account) : `Konto nr ${row.accountId}`;
    };
    const list: Column<Reservation>[] = [
      {
        id: 'house', label: 'Dom', value: (row) => row.houseName,
        render: (row) => row.houseId ? <Link component={RouterLink} to={`/domy/${row.houseId}`} sx={{ fontWeight: 600 }}>{row.houseName}</Link> : 'Dom nieznany',
      },
      {
        id: 'dates', label: 'Termin', value: (row) => row.startDate,
        render: (row) => <><Typography variant="body2">{dateRange(row.startDate, row.endDate)}</Typography><Typography variant="caption" color="text.secondary">{nights(row.nights)}</Typography></>,
      },
      { id: 'state', label: 'Stan', from: 'sm', render: (row) => <StayState stay={row} /> },
      { id: 'price', label: 'Cena', align: 'right', from: 'sm', value: (row) => row.totalPrice, render: (row) => <strong>{wholeNumber(row.totalPrice)}</strong> },
      {
        id: 'actions', label: '', align: 'right',
        render: (row) => (
          <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            {row.houseId && row.endDate > today() && <Tooltip title="Zmień termin"><IconButton size="small" aria-label="Zmień termin" onClick={() => setEditing(row)}><EditRounded fontSize="small" /></IconButton></Tooltip>}
            <Tooltip title="Usuń rezerwację"><IconButton size="small" aria-label="Usuń rezerwację" color="error" onClick={() => setCancelling(row)}><DeleteRounded fontSize="small" /></IconButton></Tooltip>
          </Stack>
        ),
      },
    ];
    if (isAdmin) list.splice(1, 0, { id: 'guest', label: 'Gość', from: 'md', value: guest, render: guest });
    return list;
  }, [isAdmin, accounts.data]);

  return (
    <>
      <PageHeader title="Rezerwacje" description={isAdmin ? 'Pobyty wszystkich gości.' : 'Twoje pobyty.'}
        actions={<Button variant="contained" component={RouterLink} to="/domy">Zarezerwuj dom</Button>} />
      <Section flush>
        <QueryView query={reservations}>
          {(list) => <DataTable rows={list} columns={columns} empty="Nie ma jeszcze żadnych rezerwacji." initialSort={{ id: 'dates', direction: 'desc' }}
            searchLabel="Szukaj po nazwie domu" searchText={(row) => row.houseName ?? ''} />}
        </QueryView>
      </Section>
      {editing && <EditDialog reservation={editing} onClose={() => setEditing(null)} />}
      {cancelling && (
        <ConfirmDialog danger title="Usunąć rezerwację?" text={`${cancelling.houseName ?? 'Dom nieznany'}, ${dateRange(cancelling.startDate, cancelling.endDate)}. Termin znów będzie wolny.`}
          confirmLabel="Usuń rezerwację" onClose={() => setCancelling(null)}
          onConfirm={async () => { await reservationsApi.remove(cancelling.id); notify.success('Rezerwacja została usunięta.'); void refresh(); }} />
      )}
    </>
  );
}

function EditDialog({ reservation, onClose }: { reservation: Reservation; onClose: () => void }) {
  const notify = useNotify();
  const refresh = useRefresh();
  const houseId = reservation.houseId!;
  const house = useQuery({ queryKey: ['house', houseId], queryFn: () => housesApi.byId(houseId) });
  const reserved = useQuery({ queryKey: ['house', houseId, 'reserved'], queryFn: () => housesApi.reservedDates(houseId) });
  const [draft, setDraft] = useState<StayDraft>({ start: dayjs(reservation.startDate), end: dayjs(reservation.endDate) });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const taken = withoutOwn(reserved.data ?? [], reservation);
  const stay = readStay(draft, taken);

  const save = async () => {
    if (!stay) return;
    setBusy(true);
    setProblem('');
    try {
      await reservationsApi.update(reservation.id, stay);
      notify.success('Termin został zmieniony.');
      void refresh();
      onClose();
    } catch (error) {
      setProblem(errorMessage(error));
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose}>
      <DialogTitle>Zmień termin: {reservation.houseName}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {problem && <Alert severity="error">{problem}</Alert>}
          <QueryView query={reserved}>
            {() => <StayFields draft={draft} onChange={setDraft} taken={taken} price={house.data?.unitPrice ?? null} startLocked={reservation.startDate < today()} />}
          </QueryView>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>Anuluj</Button>
        <Button variant="contained" disabled={!stay} loading={busy} onClick={() => void save()}>Zapisz termin</Button>
      </DialogActions>
    </Dialog>
  );
}
