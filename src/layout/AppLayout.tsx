import AccountBalanceWalletRounded from '@mui/icons-material/AccountBalanceWalletRounded';
import CodeRounded from '@mui/icons-material/CodeRounded';
import CottageRounded from '@mui/icons-material/CottageRounded';
import DescriptionRounded from '@mui/icons-material/DescriptionRounded';
import EventAvailableRounded from '@mui/icons-material/EventAvailableRounded';
import GroupRounded from '@mui/icons-material/GroupRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import PhotoLibraryRounded from '@mui/icons-material/PhotoLibraryRounded';
import SpaceDashboardRounded from '@mui/icons-material/SpaceDashboardRounded';
import {
  AppBar, Box, Button, ButtonBase, CircularProgress, Container, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon,
  ListItemText, ListSubheader, Menu, MenuItem, Stack, Toolbar, Typography,
} from '@mui/material';
import { Suspense, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { MeProvider, useAuth, useMe, useMeQuery } from '../auth/AuthProvider';
import { PersonAvatar } from '../components/SecureImage';
import { QueryView } from '../components/ui';
import { fullName, money } from '../lib/format';
import { roleLabels } from '../lib/labels';
import { ink } from '../theme';

const WIDTH = 256;

type NavigationLink = [address: string, label: string, icon: ReactNode];
const userLinks: NavigationLink[] = [
  ['/', 'Pulpit', <SpaceDashboardRounded />],
  ['/przelewy', 'Przelewy', <AccountBalanceWalletRounded />],
  ['/domy', 'Domy', <CottageRounded />],
  ['/rezerwacje', 'Rezerwacje', <EventAvailableRounded />],
  ['/raporty', 'Raporty', <DescriptionRounded />],
  ['/profil', 'Mój profil', <PersonRounded />],
];
const adminLinks: NavigationLink[] = [
  ['/admin/konta', 'Konta', <GroupRounded />],
  ['/admin/zdjecia', 'Zdjęcia', <PhotoLibraryRounded />],
  ['/admin/xml', 'Pliki XML', <CodeRounded />],
];

export function Brand({ light }: { light?: boolean }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Box component="img" src="/favicon.svg" alt="" sx={{ width: 34, height: 34 }} />
      <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em', color: light ? '#fff' : 'text.primary' }}>Java Aplikacja</Typography>
    </Stack>
  );
}

function Navigation({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin } = useMe();
  const links = (items: NavigationLink[]) => items.map(([to, label, icon]) => (
    <ListItemButton key={to} component={NavLink} to={to} end={to === '/'} onClick={onNavigate}
      sx={{
        borderRadius: 2.5, mb: 0.5, py: 1, color: 'rgba(255,255,255,.74)',
        '&:hover': { bgcolor: 'rgba(255,255,255,.07)', color: '#fff' },
        '&.active': { bgcolor: 'rgba(45,212,191,.16)', color: '#fff', '& .MuiListItemIcon-root': { color: '#5eead4' } },
      }}>
      <ListItemIcon sx={{ minWidth: 38, color: 'inherit', '& svg': { fontSize: 21 } }}>{icon}</ListItemIcon>
      <ListItemText primary={label} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '.93rem' } } }} />
    </ListItemButton>
  ));
  return (
    <Box component="nav" aria-label="Menu główne" sx={{ p: 2 }}>
      <Box sx={{ px: 1, py: 1, mb: 2 }}><Brand light /></Box>
      <List disablePadding>{links(userLinks)}</List>
      {isAdmin && (
        <List disablePadding subheader={
          <ListSubheader disableSticky sx={{ bgcolor: 'transparent', color: 'rgba(255,255,255,.6)', px: 2, pt: 2, lineHeight: 2.4, fontWeight: 700, fontSize: '.8rem' }}>
            Administracja
          </ListSubheader>}>
          {links(adminLinks)}
        </List>
      )}
    </Box>
  );
}

function UserMenu() {
  const me = useMe();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <ButtonBase onClick={(event) => setAnchor(event.currentTarget)} aria-label="Menu użytkownika" aria-haspopup="menu"
        sx={{ borderRadius: 2.5, p: 0.75, gap: 1.25, textAlign: 'left' }}>
        <PersonAvatar person={me} imageId={me.imageId} size={38} />
        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
          <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>{fullName(me)}</Typography>
          <Typography variant="caption" color="text.secondary">{roleLabels[me.accountRole]}</Typography>
        </Box>
      </ButtonBase>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { minWidth: 210, mt: 1 } } }}>
        <Box component="li" sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{me.login}</Typography>
          <Typography variant="caption" color="text.secondary">Saldo: {money(me.balance, me.currency)}</Typography>
        </Box>
        <Divider component="li" sx={{ my: 0.5 }} />
        <MenuItem onClick={() => { setAnchor(null); void navigate('/profil'); }}><ListItemIcon><PersonRounded fontSize="small" /></ListItemIcon>Mój profil</MenuItem>
        <MenuItem onClick={logout}><ListItemIcon><LogoutRounded fontSize="small" /></ListItemIcon>Wyloguj</MenuItem>
      </Menu>
    </>
  );
}

function Shell() {
  const [open, setOpen] = useState(false);
  const drawer = <Navigation onNavigate={() => setOpen(false)} />;
  const paper = { sx: { width: WIDTH, bgcolor: ink, border: 0, borderRadius: 0 } };
  return (
    <Box sx={{ display: 'flex' }}>
      <Drawer variant="temporary" open={open} onClose={() => setOpen(false)} sx={{ display: { md: 'none' } }} slotProps={{ paper }}>{drawer}</Drawer>
      <Drawer variant="permanent" open sx={{ display: { xs: 'none', md: 'block' }, width: WIDTH, flexShrink: 0 }} slotProps={{ paper }}>{drawer}</Drawer>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', borderRadius: 0 }}>
          <Toolbar sx={{ gap: 1 }}>
            <IconButton edge="start" aria-label="Otwórz menu" onClick={() => setOpen(true)} sx={{ display: { md: 'none' } }}><MenuRounded /></IconButton>
            <Box sx={{ flexGrow: 1 }} />
            <UserMenu />
          </Toolbar>
        </AppBar>
        <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
          <Suspense fallback={<Box sx={{ display: 'grid', placeItems: 'center', p: 8 }}><CircularProgress /></Box>}><Outlet /></Suspense>
        </Container>
      </Box>
    </Box>
  );
}

export function AppLayout() {
  const me = useMeQuery();
  const { logout } = useAuth();
  return (
    <>
      <QueryView query={me}>{(account) => <MeProvider value={account}><Shell /></MeProvider>}</QueryView>
      {me.isError && !me.data && <Box sx={{ px: 3 }}><Button startIcon={<LogoutRounded />} onClick={logout}>Wyloguj</Button></Box>}
    </>
  );
}
