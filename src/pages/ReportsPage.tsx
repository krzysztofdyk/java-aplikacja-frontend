import { Grid, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { files, transfersApi } from '../api/endpoints';
import { useMe } from '../auth/AuthProvider';
import { partyText, TransferAmount } from '../components/transfers';
import { DataTable } from '../components/DataTable';
import { DownloadButton, PageHeader, QueryView, Section } from '../components/ui';
import { dateTime } from '../lib/format';

function Report({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <Grid size={{ xs: 12, md: 4 }}><Section title={title}><Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>{text}</Typography>{children}</Section></Grid>;
}

export default function ReportsPage() {
  const me = useMe();
  const transfers = useQuery({ queryKey: ['transfers'], queryFn: transfersApi.list });
  return (
    <>
      <PageHeader title="Raporty" description="Dokumenty są tworzone z aktualnych danych w chwili pobrania." />
      <Grid container spacing={2.5}>
        <Report title="Historia przelewów" text="Dokument Word z przelewami wysłanymi z Twojego konta.">
          <DownloadButton variant="outlined" url={files.accountTransfers(me.id)} fallbackName="historia-przelewow.docx">Pobierz Word</DownloadButton>
        </Report>
        <Report title="Profil" text="Dokument Word z Twoimi danymi i zdjęciem.">
          <DownloadButton variant="outlined" url={files.profile(me.id)} fallbackName="profil.docx">Pobierz Word</DownloadButton>
        </Report>
        {me.isAdmin && (
          <Report title="Lista kont" text="Arkusz Excel ze wszystkimi kontami w systemie.">
            <DownloadButton variant="outlined" url={files.accountsExcel} fallbackName="konta.xlsx">Pobierz Excel</DownloadButton>
          </Report>
        )}
        <Grid size={12}>
          <Section flush title="Potwierdzenia przelewów">
            <QueryView query={transfers}>
              {(list) => (
                <DataTable rows={list} empty="Nie ma jeszcze żadnych przelewów." initialSort={{ id: 'date', direction: 'desc' }}
                  columns={[
                    { id: 'party', label: 'Przelew', value: (row) => partyText(row, me.id), render: (row) => <strong>{partyText(row, me.id)}</strong> },
                    { id: 'date', label: 'Data', from: 'sm', value: (row) => row.createdAt, render: (row) => dateTime(row.createdAt) },
                    { id: 'amount', label: 'Kwota', align: 'right', from: 'sm', value: (row) => row.amount, render: (row) => <TransferAmount transfer={row} /> },
                    { id: 'file', label: '', align: 'right', render: (row) => <DownloadButton size="small" url={files.transferConfirmation(row.id)} fallbackName="potwierdzenie.docx">Word</DownloadButton> },
                  ]} />
              )}
            </QueryView>
          </Section>
        </Grid>
      </Grid>
    </>
  );
}
