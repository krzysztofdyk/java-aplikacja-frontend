import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { housesApi } from '../api/endpoints';
import type { House } from '../api/types';
import { useRefresh } from '../lib/useRefresh';
import { FormField, showFieldErrors } from './FormField';
import { useNotify } from './Notifications';

const whole = /^\d{1,12}$/;
const schema = z.object({
  name: z.string().trim().min(1, 'Podaj nazwę').max(255, 'Najwyżej 255 znaków'),
  unitPrice: z.string().trim().regex(whole, 'Podaj liczbę całkowitą'),
  area: z.string().trim().refine((text) => !text || whole.test(text), 'Podaj liczbę całkowitą'),
  description: z.string().trim().max(255, 'Najwyżej 255 znaków'),
});

export function HouseDialog({ house, onClose }: { house?: House; onClose: () => void }) {
  const notify = useNotify();
  const refresh = useRefresh();
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: house?.name ?? '', unitPrice: house?.unitPrice?.toString() ?? '', area: house?.area?.toString() ?? '', description: house?.description ?? '',
    },
  });
  const submit = handleSubmit(async (values) => {
    setProblem('');
    const input = {
      name: values.name, unitPrice: Number(values.unitPrice), area: values.area ? Number(values.area) : null, description: values.description || null,
    };
    try {
      await (house ? housesApi.update(house.id, input) : housesApi.create(input));
      notify.success(house ? 'Dom został zapisany.' : 'Dom został dodany.');
      void refresh();
      onClose();
    } catch (error) {
      setProblem(showFieldErrors(error, setError, ['name', 'unitPrice', 'area', 'description']));
    }
  });
  return (
    <Dialog open onClose={onClose} maxWidth="sm">
      <form onSubmit={(event) => void submit(event)} noValidate>
        <DialogTitle>{house ? 'Edytuj dom' : 'Dodaj dom'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ pt: 1 }}>
            {problem && <Grid size={12}><Alert severity="error">{problem}</Alert></Grid>}
            <Grid size={12}><FormField name="name" control={control} label="Nazwa" autoFocus /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormField name="unitPrice" control={control} label="Cena za noc" slotProps={{ htmlInput: { inputMode: 'numeric' } }} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><FormField name="area" control={control} label="Powierzchnia w m² (opcjonalnie)" slotProps={{ htmlInput: { inputMode: 'numeric' } }} /></Grid>
            <Grid size={12}><FormField name="description" control={control} label="Opis (opcjonalnie)" multiline minRows={3} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>Anuluj</Button>
          <Button type="submit" variant="contained" loading={formState.isSubmitting}>Zapisz</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
