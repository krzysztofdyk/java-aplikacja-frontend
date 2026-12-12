import AddRounded from '@mui/icons-material/AddRounded';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { transfersApi } from '../api/endpoints';
import type { Transfer } from '../api/types';
import { useMe } from '../auth/AuthProvider';
import { DataTable, type Column } from '../components/DataTable';
import { DirectionIcon, directionOf, partyText, TransferAmount, type Direction } from '../components/transfers';
import { PageHeader, QueryView, Section } from '../components/ui';
import { dateTime } from '../lib/format';

export default function TransfersPage() {
  const me = useMe();
  const navigate = useNavigate();
  const transfers = useQuery({ queryKey: ['transfers'], queryFn: transfersApi.list });
  const [direction, setDirection] = useState<Direction | 'all'>('all');
  const [currency, setCurrency] = useState('all');

  const columns = useMemo<Column<Transfer>[]>(() => [
    {
      id: 'party', label: me.isAdmin ? 'Strony przelewu' : 'Odbiorca lub nadawca', value: (row) => partyText(row, me.id),
      render: (row) => (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <DirectionIcon transfer={row} />
          <div>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{partyText(row, me.id)}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: { md: 'none' } }}>{dateTime(row.createdAt)}</Typography>
          </div>
        </Stack>
      ),
    },
    { id: 'title', label: 'Tytuł', from: 'sm', value: (row) => row.title, render: (row) => <span style={{ overflowWrap: 'anywhere' }}>{row.title || 'Bez tytułu'}</span> },
    { id: 'date', label: 'Data', from: 'md', value: (row) => row.createdAt, render: (row) => dateTime(row.createdAt) },
    { id: 'amount', label: 'Kwota', align: 'right', value: (row) => row.amount, render: (row) => <TransferAmount transfer={row} /> },
  ], [me.id, me.isAdmin]);

  return (
    <>
      <PageHeader title="Przelewy" description={me.isAdmin ? 'Wszystkie przelewy w systemie.' : 'Przelewy wysłane i otrzymane.'}
        actions={<Button variant="contained" startIcon={<AddRounded />} component={Link} to="/przelewy/nowy">Nowy przelew</Button>} />
      <Section flush>
        <QueryView query={transfers}>
          {(list) => {
            const currencies = [...new Set(list.map((row) => row.currency))].sort();
            const rows = list.filter((row) => (direction === 'all' || directionOf(row, me.id) === direction) && (currency === 'all' || row.currency === currency));
            return (
              <DataTable rows={rows} columns={columns} empty={list.length ? 'Nic nie pasuje do wybranych filtrów.' : 'Nie ma jeszcze żadnych przelewów.'}
                initialSort={{ id: 'date', direction: 'desc' }} searchLabel="Szukaj osoby lub tytułu"
                searchText={(row) => `${partyText(row, 0)} ${row.title ?? ''}`} onRowClick={(row) => void navigate(`/przelewy/${row.id}`)}
                filters={<>
                  <TextField select label="Kierunek" value={direction} onChange={(event) => setDirection(event.target.value as Direction | 'all')} sx={{ maxWidth: { sm: 190 } }}>
                    <MenuItem value="all">Wszystkie</MenuItem><MenuItem value="out">Wysłane przeze mnie</MenuItem><MenuItem value="in">Otrzymane</MenuItem>
                    {me.isAdmin && <MenuItem value="other">Innych osób</MenuItem>}
                  </TextField>
                  {currencies.length > 1 && (
                    <TextField select label="Waluta" value={currency} onChange={(event) => setCurrency(event.target.value)} sx={{ maxWidth: { sm: 130 } }}>
                      <MenuItem value="all">Wszystkie</MenuItem>{currencies.map((code) => <MenuItem key={code} value={code}>{code}</MenuItem>)}
                    </TextField>
                  )}
                </>} />
            );
          }}
        </QueryView>
      </Section>
    </>
  );
}
