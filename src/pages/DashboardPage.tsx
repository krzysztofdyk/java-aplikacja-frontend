import AddRounded from '@mui/icons-material/AddRounded';
import { Box, Button, Card, Divider, Grid, List, ListItemButton, ListItemIcon, ListItemText, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Link } from 'react-router';
import { accountsApi, housesApi, reservationsApi, transfersApi } from '../api/endpoints';
import { useMe } from '../auth/AuthProvider';
import { DirectionIcon, partyText, TransferAmount } from '../components/transfers';
import { Details, EmptyState, PageHeader, QueryView, RoleChip, Section, StatusChip } from '../components/ui';
import { dateRange, dateTime, money, nights, plural, wholeNumber } from '../lib/format';
import { ink } from '../theme';

export default function DashboardPage() {
  const me = useMe();
  const transfers = useQuery({ queryKey: ['transfers'], queryFn: transfersApi.list });
  const summary = useQuery({ queryKey: ['transfers', 'summary'], queryFn: transfersApi.summary });
  const reservations = useQuery({ queryKey: ['reservations'], queryFn: reservationsApi.list });

  return (
    <>
      <PageHeader title={`Dzień dobry, ${me.firstName}`} description={dayjs().format('dddd, D MMMM YYYY')} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card sx={{ height: '100%', p: { xs: 3, sm: 4 }, color: '#fff', border: 0, background: `radial-gradient(90% 130% at 100% 0%, #0f766e 0%, transparent 75%), ${ink}` }}>
            <Typography sx={{ color: 'rgba(255,255,255,.8)', fontWeight: 600 }}>Saldo konta</Typography>
            <Typography data-testid="balance" sx={{ fontSize: { xs: '2.2rem', sm: '2.9rem' }, fontWeight: 750, letterSpacing: '-0.03em', lineHeight: 1.25, fontVariantNumeric: 'tabular-nums' }}>
              {money(me.balance, me.currency)}
            </Typography>
            <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 3, flexWrap: 'wrap' }}>
              <Button variant="contained" startIcon={<AddRounded />} component={Link} to="/przelewy/nowy"
                sx={{ bgcolor: '#fff', color: ink, '&:hover': { bgcolor: '#e6f4f2' } }}>Nowy przelew</Button>
              <Button component={Link} to="/domy" sx={{ color: '#fff', border: '1px solid rgba(255,255,255,.35)' }}>Zarezerwuj dom</Button>
            </Stack>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Section title="Twoje konto" action={<Button size="small" component={Link} to="/profil">Profil</Button>}>
            <Details items={[
              ['Login', me.login], ['Numer konta', me.id], ['Email', me.email], ['Miasto', me.city || null],
              ['Rola', <RoleChip role={me.accountRole} />], ['Status', <StatusChip status={me.keyStatus} />],
            ]} />
          </Section>
        </Grid>

        {me.isAdmin && <Grid size={12}><AdminSummary /></Grid>}

        <Grid size={{ xs: 12, md: 7 }}>
          <Section flush title={me.isAdmin ? 'Ostatnie przelewy w systemie' : 'Ostatnie przelewy'} action={<Button size="small" component={Link} to="/przelewy">Wszystkie</Button>}>
            <QueryView query={transfers}>
              {(list) => list.length === 0 ? <EmptyState text="Nie ma jeszcze żadnych przelewów." /> : (
                <List disablePadding sx={{ pb: 1 }}>
                  {[...list].sort((a, b) => b.id - a.id).slice(0, 5).map((transfer) => (
                    <ListItemButton key={transfer.id} component={Link} to={`/przelewy/${transfer.id}`} sx={{ px: 3 }}>
                      <ListItemIcon><DirectionIcon transfer={transfer} /></ListItemIcon>
                      <ListItemText primary={partyText(transfer, me.id)} secondary={`${transfer.title || 'Bez tytułu'}, ${dateTime(transfer.createdAt)}`}
                        slotProps={{ primary: { noWrap: true, sx: { fontWeight: 600 } }, secondary: { noWrap: true } }} sx={{ mr: 2 }} />
                      <TransferAmount transfer={transfer} />
                    </ListItemButton>
                  ))}
                </List>
              )}
            </QueryView>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2.5}>
            <Section title={me.isAdmin ? 'Najbliższe rezerwacje gości' : 'Najbliższe rezerwacje'} action={<Button size="small" component={Link} to="/rezerwacje">Wszystkie</Button>}>
              <QueryView query={reservations}>
                {(list) => {
                  const today = dayjs().format('YYYY-MM-DD');
                  const next = list.filter((item) => item.endDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 3);
                  return next.length === 0 ? <Typography color="text.secondary">Brak nadchodzących pobytów.</Typography> : (
                    <Stack spacing={1.5} divider={<Divider />}>
                      {next.map((item) => (
                        <Box key={item.id}>
                          <Typography sx={{ fontWeight: 600 }}>{item.houseName ?? 'Dom nieznany'}</Typography>
                          <Typography variant="body2" color="text.secondary">{dateRange(item.startDate, item.endDate)}, {nights(item.nights)}</Typography>
                        </Box>
                      ))}
                    </Stack>
                  );
                }}
              </QueryView>
            </Section>
            <Section title="Suma przelewów">
              <QueryView query={summary}>
                {(list) => list.length === 0 ? <Typography color="text.secondary">Brak przelewów.</Typography> : (
                  <Details items={list.map((item) => [item.currency, `${money(item.total, item.currency)} (${plural(item.count, 'przelew', 'przelewy', 'przelewów')})`])} />
                )}
              </QueryView>
            </Section>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}

function AdminSummary() {
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountsApi.list });
  const houses = useQuery({ queryKey: ['houses'], queryFn: housesApi.list });
  const numbers: [string, number | undefined, string][] = [
    ['Wszystkie konta', accounts.data?.length, '/admin/konta'],
    ['Nieaktywne konta', accounts.data?.filter((account) => account.keyStatus === 'Inactive').length, '/admin/konta'],
    ['Domy', houses.data?.length, '/domy'],
  ];
  return (
    <Grid container spacing={2.5}>
      {numbers.map(([label, value, to]) => (
        <Grid key={label} size={{ xs: 12, sm: 4 }}>
          <Card component={Link} to={to} sx={{ display: 'block', p: 2.5, textDecoration: 'none', color: 'inherit', '&:hover': { borderColor: 'primary.light' } }}>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="h5">{value === undefined ? '—' : wholeNumber(value)}</Typography>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
