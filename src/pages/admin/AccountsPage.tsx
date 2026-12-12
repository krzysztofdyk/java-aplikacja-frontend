import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { accountsApi, files } from '../../api/endpoints';
import type { Account, AccountRole, KeyStatus } from '../../api/types';
import { DataTable, type Column } from '../../components/DataTable';
import { PersonAvatar } from '../../components/SecureImage';
import { DownloadButton, PageHeader, QueryView, RoleChip, Section, StatusChip } from '../../components/ui';
import { fullName, money } from '../../lib/format';
import { keyStatusLabels, roleLabels } from '../../lib/labels';

const columns: Column<Account>[] = [
  {
    id: 'name', label: 'Osoba', value: (row) => `${row.lastName} ${row.firstName}`,
    render: (row) => (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <PersonAvatar person={row} imageId={row.imageId} size={36} />
        <div><Typography variant="body2" sx={{ fontWeight: 600 }}>{fullName(row)}</Typography><Typography variant="caption" color="text.secondary">{row.login}</Typography></div>
      </Stack>
    ),
  },
  { id: 'email', label: 'Email', from: 'lg', value: (row) => row.email, render: (row) => row.email ?? '—' },
  { id: 'role', label: 'Rola', from: 'sm', value: (row) => roleLabels[row.accountRole], render: (row) => <RoleChip role={row.accountRole} /> },
  { id: 'status', label: 'Status', from: 'sm', value: (row) => row.keyStatus, render: (row) => <StatusChip status={row.keyStatus} /> },
  { id: 'balance', label: 'Saldo', align: 'right', value: (row) => row.balance, render: (row) => <strong style={{ whiteSpace: 'nowrap' }}>{money(row.balance, row.currency)}</strong> },
];

export default function AccountsPage() {
  const navigate = useNavigate();
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountsApi.list });
  const [status, setStatus] = useState<KeyStatus | 'all'>('all');
  const [role, setRole] = useState<AccountRole | 'all'>('all');
  return (
    <>
      <PageHeader title="Konta" description="Wszystkie konta w systemie. Wybierz konto, aby nim zarządzać."
        actions={<DownloadButton variant="outlined" url={files.accountsExcel} fallbackName="konta.xlsx">Lista w Excelu</DownloadButton>} />
      <Section flush>
        <QueryView query={accounts}>
          {(list) => (
            <DataTable columns={columns} initialSort={{ id: 'name', direction: 'asc' }} empty="Nic nie pasuje do wybranych filtrów."
              rows={list.filter((row) => (status === 'all' || row.keyStatus === status) && (role === 'all' || row.accountRole === role))}
              searchLabel="Szukaj osoby, loginu lub adresu email" searchText={(row) => `${fullName(row)} ${row.login} ${row.email ?? ''}`}
              onRowClick={(row) => void navigate(`/admin/konta/${row.id}`)}
              filters={<>
                <TextField select label="Status" value={status} onChange={(event) => setStatus(event.target.value as KeyStatus | 'all')} sx={{ maxWidth: { sm: 150 } }}>
                  <MenuItem value="all">Wszystkie</MenuItem>{Object.entries(keyStatusLabels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                </TextField>
                <TextField select label="Rola" value={role} onChange={(event) => setRole(event.target.value as AccountRole | 'all')} sx={{ maxWidth: { sm: 170 } }}>
                  <MenuItem value="all">Wszystkie</MenuItem>{Object.entries(roleLabels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                </TextField>
              </>} />
          )}
        </QueryView>
      </Section>
    </>
  );
}
