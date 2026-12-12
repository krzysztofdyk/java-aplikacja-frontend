import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import { accountsApi, adminApi, files } from '../../api/endpoints';
import type { Account, AccountRole } from '../../api/types';
import { useMe } from '../../auth/AuthProvider';
import { BalanceHistory, PhotoEditor, ProfileForm } from '../../components/account';
import { useNotify } from '../../components/Notifications';
import { ConfirmDialog, Details, DownloadButton, PageHeader, QueryView, RoleChip, Section, StatusChip } from '../../components/ui';
import { parseAmount } from '../../lib/amount';
import { fullName, money } from '../../lib/format';
import { accountStatusLabels, roleLabels } from '../../lib/labels';
import { useRefresh } from '../../lib/useRefresh';

export default function AccountPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const account = useQuery({ queryKey: ['account', id], queryFn: () => accountsApi.byId(id) });
  const operations = useQuery({ queryKey: ['operations', id], queryFn: () => accountsApi.balanceOperations(id) });
  return (
    <>
      <Button size="small" startIcon={<ArrowBackRounded />} component={Link} to="/admin/konta" sx={{ mb: 1.5 }}>Konta</Button>
      <QueryView query={account}>
        {(item) => (
          <>
            <PageHeader title={fullName(item)} description={`Konto nr ${item.id}, login ${item.login}`} actions={<>
              <DownloadButton variant="outlined" url={files.profile(id)} fallbackName="profil.docx">Profil</DownloadButton>
              <DownloadButton variant="outlined" url={files.accountTransfers(id)} fallbackName="historia-przelewow.docx">Historia przelewów</DownloadButton>
            </>} />
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 7 }}><Section title="Dane osobowe"><Stack spacing={3}><PhotoEditor account={item} /><ProfileForm key={item.id} account={item} /></Stack></Section></Grid>
              <Grid size={{ xs: 12, md: 5 }}><Management account={item} /></Grid>
              <Grid size={12}>
                <Section flush title="Historia salda">
                  <QueryView query={operations}>{(list) => <BalanceHistory operations={list} onTransfer={(transfer) => void navigate(`/przelewy/${transfer}`)} />}</QueryView>
                </Section>
              </Grid>
            </Grid>
          </>
        )}
      </QueryView>
    </>
  );
}

function Management({ account }: { account: Account }) {
  const own = useMe().id === account.id;
  const notify = useNotify();
  const refresh = useRefresh();
  const [role, setRole] = useState<AccountRole | null>(null);
  const [changingStatus, setChangingStatus] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const active = account.keyStatus === 'Active';
  return (
    <Section title="Zarządzanie kontem">
      <Stack spacing={3}>
        <Details items={[
          ['Saldo', money(account.balance, account.currency)], ['Rola', <RoleChip role={account.accountRole} />], ['Status', <StatusChip status={account.keyStatus} />],
          ['Stanowisko', account.accountStatus && accountStatusLabels[account.accountStatus]], ['Wysłane przelewy', account.transferIdList.length],
        ]} />
        <TextField select label="Rola" value={account.accountRole} disabled={own} onChange={(event) => setRole(event.target.value as AccountRole)}
          helperText={own ? 'Nie możesz zmienić własnej roli ani statusu.' : 'Administrator ma dostęp do wszystkich danych.'}>
          {Object.entries(roleLabels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => setAdjusting(true)}>Skoryguj saldo</Button>
          {!own && <Button variant="outlined" color={active ? 'error' : 'success'} onClick={() => setChangingStatus(true)}>{active ? 'Dezaktywuj konto' : 'Aktywuj konto'}</Button>}
        </Stack>
      </Stack>
      {role && (
        <ConfirmDialog title="Zmienić rolę?" text={`${fullName(account)}: ${roleLabels[account.accountRole]} → ${roleLabels[role]}.`} confirmLabel="Zmień rolę" onClose={() => setRole(null)}
          onConfirm={async () => { await adminApi.setRole(account.id, role); notify.success('Rola została zmieniona.'); await refresh(); }} />
      )}
      {changingStatus && (
        <ConfirmDialog danger={active} title={active ? 'Dezaktywować konto?' : 'Aktywować konto?'} confirmLabel={active ? 'Dezaktywuj konto' : 'Aktywuj konto'}
          text={active ? `${fullName(account)} nie zaloguje się i nie otrzyma przelewów.` : `${fullName(account)} znów będzie mieć dostęp do konta.`} onClose={() => setChangingStatus(false)}
          onConfirm={async () => { await adminApi.setStatus(account.id, active ? 'Inactive' : 'Active'); notify.success(active ? 'Konto zostało dezaktywowane.' : 'Konto zostało aktywowane.'); await refresh(); }} />
      )}
      {adjusting && <BalanceDialog account={account} onClose={() => setAdjusting(false)} />}
    </Section>
  );
}

/** The backend has no protection against a repeated correction, so after a lost answer the administrator must check the history. */
function BalanceDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const notify = useNotify();
  const refresh = useRefresh();
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const amount = parseAmount(text, account.currency, true);
  const save = async () => {
    if (!amount || sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem('');
    try {
      await adminApi.adjustBalance(account.id, amount);
      notify.success('Saldo zostało skorygowane.');
      onClose();
    } catch (error) {
      setProblem(errorMessage(error));
      setBusy(false);
      sending.current = false;
    }
    void refresh();
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose}>
      <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <DialogTitle>Skoryguj saldo</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 2 }}>{fullName(account)}, obecne saldo {money(account.balance, account.currency)}. Korekta zostanie zapisana w historii.</Typography>
          {problem && <Alert severity="error" sx={{ mb: 2 }}>{problem}</Alert>}
          <TextField label="Kwota korekty" value={text} autoFocus autoComplete="off" onChange={(event) => setText(event.target.value)}
            error={text !== '' && text !== '-' && !amount} helperText="Kwota ujemna zmniejsza saldo, na przykład -20,00"
            slotProps={{ input: { endAdornment: <InputAdornment position="end">{account.currency}</InputAdornment> } }} />
          {amount && <Typography sx={{ mt: 2, fontWeight: 700 }}>Saldo po korekcie: {money(account.balance + Number(amount), account.currency)}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={busy}>Anuluj</Button>
          <Button type="submit" variant="contained" disabled={!amount} loading={busy}>Zapisz korektę</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
