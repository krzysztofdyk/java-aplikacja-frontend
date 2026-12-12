import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Grid, Link, MenuItem, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { z } from 'zod';
import { ApiError } from '../api/client';
import { authApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthProvider';
import { FormField, showFieldErrors } from '../components/FormField';
import { useNotify } from '../components/Notifications';
import { newPassword, profileFields } from '../lib/schemas';
import { GuestLayout } from './GuestLayout';

const CURRENCIES = ['PLN', 'EUR', 'USD', 'GBP', 'CHF'];

const schema = z.object({
  ...profileFields,
  login: z.string().trim().regex(/^[\p{L}\p{N}._@+-]{3,100}$/u, 'Od 3 do 100 znaków: litery, cyfry oraz . _ @ + -'),
  password: newPassword,
  repeated: z.string(),
  currency: z.string(),
}).refine((form) => form.password === form.repeated, { path: ['repeated'], message: 'Hasła są różne' });

export function RegisterPage() {
  const { login } = useAuth();
  const notify = useNotify();
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', city: '', login: '', password: '', repeated: '', currency: 'PLN' },
  });

  const submit = handleSubmit(async ({ repeated: _, ...input }) => {
    setProblem('');
    try {
      await authApi.register(input);
      await login(input.login, input.password);
      notify.success('Konto zostało utworzone.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError(error.message.includes('login') ? 'login' : 'email', { message: error.message });
      } else {
        setProblem(showFieldErrors(error, setError, ['firstName', 'lastName', 'email', 'city', 'login', 'password', 'currency']));
      }
    }
  });

  return (
    <GuestLayout title="Załóż konto" text="Nowe konto ma zerowe saldo. Waluty nie można później zmienić." width={560}>
      <Grid container component="form" spacing={2} onSubmit={(event) => void submit(event)} noValidate>
        {problem && <Grid size={12}><Alert severity="error">{problem}</Alert></Grid>}
        <Grid size={{ xs: 12, sm: 6 }}><FormField name="firstName" control={control} label="Imię" autoComplete="given-name" autoFocus /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><FormField name="lastName" control={control} label="Nazwisko" autoComplete="family-name" /></Grid>
        <Grid size={12}><FormField name="email" control={control} label="Email" type="email" autoComplete="email" /></Grid>
        <Grid size={{ xs: 12, sm: 7 }}><FormField name="city" control={control} label="Miasto (opcjonalnie)" autoComplete="address-level2" /></Grid>
        <Grid size={{ xs: 12, sm: 5 }}>
          <FormField name="currency" control={control} label="Waluta konta" select>
            {CURRENCIES.map((currency) => <MenuItem key={currency} value={currency}>{currency}</MenuItem>)}
          </FormField>
        </Grid>
        <Grid size={12}><FormField name="login" control={control} label="Login" autoComplete="username" /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><FormField name="password" control={control} label="Hasło" type="password" autoComplete="new-password" helperText="Co najmniej 8 znaków" /></Grid>
        <Grid size={{ xs: 12, sm: 6 }}><FormField name="repeated" control={control} label="Powtórz hasło" type="password" autoComplete="new-password" /></Grid>
        <Grid size={12}><Button type="submit" variant="contained" size="large" fullWidth loading={formState.isSubmitting}>Załóż konto</Button></Grid>
        <Grid size={12}><Typography variant="body2" color="text.secondary">Masz już konto? <Link component={RouterLink} to="/logowanie">Zaloguj się</Link></Typography></Grid>
      </Grid>
    </GuestLayout>
  );
}
