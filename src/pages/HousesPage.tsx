import AddRounded from '@mui/icons-material/AddRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { Button, Card, CardActionArea, CardContent, Grid, InputAdornment, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { housesApi } from '../api/endpoints';
import { useMe } from '../auth/AuthProvider';
import { HouseCover } from '../components/HouseCover';
import { HouseDialog } from '../components/HouseDialog';
import { EmptyState, PageHeader, QueryView } from '../components/ui';
import { wholeNumber } from '../lib/format';

export default function HousesPage() {
  const { isAdmin } = useMe();
  const houses = useQuery({ queryKey: ['houses'], queryFn: housesApi.list });
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const wanted = search.trim().toLocaleLowerCase('pl');

  return (
    <>
      <PageHeader title="Domy" description="Wybierz dom, sprawdź wolne terminy i zarezerwuj pobyt."
        actions={isAdmin && <Button variant="contained" startIcon={<AddRounded />} onClick={() => setAdding(true)}>Dodaj dom</Button>} />
      <TextField placeholder="Szukaj po nazwie lub opisie" value={search} onChange={(event) => setSearch(event.target.value)} sx={{ maxWidth: 360, mb: 3, bgcolor: 'background.paper' }}
        slotProps={{ htmlInput: { 'aria-label': 'Szukaj domu' }, input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }} />
      <QueryView query={houses}>
        {(list) => {
          const found = list.filter((house) => `${house.name} ${house.description}`.toLocaleLowerCase('pl').includes(wanted))
            .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'pl'));
          if (found.length === 0) return <EmptyState text={list.length ? 'Nic nie pasuje do wyszukiwania.' : 'Nie ma jeszcze żadnych domów.'} />;
          return (
            <Grid container spacing={2.5}>
              {found.map((house) => (
                <Grid key={house.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Card sx={{ height: '100%' }}>
                    <CardActionArea component={Link} to={`/domy/${house.id}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
                      <HouseCover id={house.id} height={120} />
                      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="h6" component="h2">{house.name ?? `Dom nr ${house.id}`}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2, overflowWrap: 'anywhere' }}>{house.description || 'Brak opisu'}</Typography>
                        <Typography variant="body2" sx={{ mt: 'auto' }}>
                          {house.unitPrice === null ? 'Cena nieustalona' : <><strong style={{ fontSize: '1.15rem' }}>{wholeNumber(house.unitPrice)}</strong> za noc</>}
                          {house.area !== null && `, ${wholeNumber(house.area)} m²`}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
          );
        }}
      </QueryView>
      {adding && <HouseDialog onClose={() => setAdding(false)} />}
    </>
  );
}
