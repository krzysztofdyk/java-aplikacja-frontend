import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Link, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { z } from 'zod';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { FormField } from '../components/FormField';
import { GuestLayout } from './GuestLayout';

const schema = z.object({ login: z.string().trim().min(1, 'Podaj login'), password: z.string().min(1, 'Podaj hasło') });

export function LoginPage() {
  const { login, ended } = useAuth();
  const [problem, setProblem] = useState('');
  const { control, handleSubmit, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { login: '', password: '' } });

  // After success GuestOnly moves the user to the right page.
  const submit = handleSubmit(async (values) => {
    setProblem('');
    try {
      await login(values.login, values.password);
    } catch (error) {
      setProblem(errorMessage(error));
    }
  });

  return (
    <GuestLayout title="Zaloguj się" text="Podaj login i hasło do swojego konta.">
      <Stack component="form" spacing={2} onSubmit={(event) => void submit(event)} noValidate>
        {problem ? <Alert severity="error">{problem}</Alert>
          : ended === 'expired' && <Alert severity="info">Sesja wygasła. Zaloguj się ponownie.</Alert>}
        <FormField name="login" control={control} label="Login" autoComplete="username" autoFocus />
        <FormField name="password" control={control} label="Hasło" type="password" autoComplete="current-password" />
        <Button type="submit" variant="contained" size="large" loading={formState.isSubmitting}>Zaloguj się</Button>
        <Typography variant="body2" color="text.secondary">
          Nie masz konta? <Link component={RouterLink} to="/rejestracja">Zarejestruj się</Link>
        </Typography>
      </Stack>
    </GuestLayout>
  );
}
