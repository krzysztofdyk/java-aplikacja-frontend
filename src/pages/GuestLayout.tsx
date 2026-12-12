import { Box, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Brand } from '../layout/AppLayout';
import { ink } from '../theme';

export function GuestLayout({ title, text, children, width = 400 }: { title: string; text: string; children: ReactNode; width?: number }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' } }}>
      <Box sx={{
        display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'space-between', p: 6, color: '#fff',
        background: `radial-gradient(90% 70% at 100% 100%, #0f766e 0%, transparent 70%), ${ink}`,
      }}>
        <Brand light />
        <Box sx={{ maxWidth: 400 }}>
          <Typography variant="h3" component="p" sx={{ fontWeight: 750, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
            Konto, przelewy i rezerwacje w jednym miejscu.
          </Typography>
          <Typography sx={{ mt: 2.5, color: 'rgba(255,255,255,.75)' }}>
            Sprawdzaj saldo, wysyłaj przelewy, rezerwuj domy i pobieraj raporty.
          </Typography>
        </Box>
        <Box />
      </Box>
      <Box component="main" sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 } }}>
        <Paper variant="outlined" sx={{ width: '100%', maxWidth: width, p: { xs: 3, sm: 4 } }}>
          <Box sx={{ display: { md: 'none' }, mb: 3 }}><Brand /></Box>
          <Typography variant="h4" component="h1">{title}</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>{text}</Typography>
          {children}
        </Paper>
      </Box>
    </Box>
  );
}
