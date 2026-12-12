import { Alert, Box, Button, Typography } from '@mui/material';
import { lazy, type ReactNode } from 'react';
import { createBrowserRouter, Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth, useMe } from './auth/AuthProvider';
import { AppLayout } from './layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const TransfersPage = lazy(() => import('./pages/TransfersPage'));
const NewTransferPage = lazy(() => import('./pages/NewTransferPage'));
const TransferPage = lazy(() => import('./pages/TransferPage'));
const HousesPage = lazy(() => import('./pages/HousesPage'));
const HousePage = lazy(() => import('./pages/HousePage'));
const ReservationsPage = lazy(() => import('./pages/ReservationsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const AccountsPage = lazy(() => import('./pages/admin/AccountsPage'));
const AccountPage = lazy(() => import('./pages/admin/AccountPage'));
const ImagesPage = lazy(() => import('./pages/admin/ImagesPage'));
const XmlPage = lazy(() => import('./pages/admin/XmlPage'));

function Message({ title, text }: { title: string; text: string }) {
  return (
    <Box sx={{ py: 8, textAlign: 'center' }}>
      <Typography variant="h4" component="h1" gutterBottom>{title}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>{text}</Typography>
      <Button variant="contained" component={Link} to="/">Wróć na pulpit</Button>
    </Box>
  );
}

function RequireLogin({ children }: { children: ReactNode }) {
  const { session, ended } = useAuth();
  const location = useLocation();
  if (session) return children;
  // Back to the same page after logging in again, unless the user has logged out on purpose.
  const from = ended === 'logout' ? undefined : location.pathname + location.search;
  return <Navigate to="/logowanie" replace state={{ from }} />;
}

function GuestOnly() {
  const { session } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  return session ? <Navigate to={from ?? '/'} replace /> : <Outlet />;
}

function AdminOnly() {
  return useMe().isAdmin ? <Outlet /> : <Message title="Brak dostępu" text="Ta strona jest tylko dla administratorów." />;
}

function Crash() {
  return (
    <Box sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
      <Alert severity="error" action={<Button color="inherit" onClick={() => window.location.assign('/')}>Odśwież</Button>}>
        Coś poszło nie tak. Odśwież aplikację.
      </Alert>
    </Box>
  );
}

export const router = createBrowserRouter([{
  errorElement: <Crash />,
  children: [
    {
      element: <GuestOnly />,
      children: [
        { path: '/logowanie', element: <LoginPage /> },
        { path: '/rejestracja', element: <RegisterPage /> },
      ],
    },
    {
      element: <RequireLogin><AppLayout /></RequireLogin>,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: 'profil', element: <ProfilePage /> },
        { path: 'przelewy', element: <TransfersPage /> },
        { path: 'przelewy/nowy', element: <NewTransferPage /> },
        { path: 'przelewy/:id', element: <TransferPage /> },
        { path: 'domy', element: <HousesPage /> },
        { path: 'domy/:id', element: <HousePage /> },
        { path: 'rezerwacje', element: <ReservationsPage /> },
        { path: 'raporty', element: <ReportsPage /> },
        {
          path: 'admin',
          element: <AdminOnly />,
          children: [
            { index: true, element: <Navigate to="konta" replace /> },
            { path: 'konta', element: <AccountsPage /> },
            { path: 'konta/:id', element: <AccountPage /> },
            { path: 'zdjecia', element: <ImagesPage /> },
            { path: 'xml', element: <XmlPage /> },
          ],
        },
        { path: '*', element: <Message title="Nie ma takiej strony" text="Adres jest nieprawidłowy albo strona została przeniesiona." /> },
      ],
    },
  ],
}]);
