import UploadRounded from '@mui/icons-material/UploadRounded';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { files, xmlApi } from '../../api/endpoints';
import type { XmlInfo } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import { useNotify } from '../../components/Notifications';
import { ConfirmDialog, DownloadButton, PageHeader, QueryView, Section } from '../../components/ui';
import { useRefresh } from '../../lib/useRefresh';

export default function XmlPage() {
  const notify = useNotify();
  const refresh = useRefresh();
  const input = useRef<HTMLInputElement>(null);
  const list = useQuery({ queryKey: ['xml'], queryFn: xmlApi.list });
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<XmlInfo | null>(null);
  const [deleting, setDeleting] = useState<XmlInfo | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      await xmlApi.upload(file);
      notify.success('Plik został dodany.');
      await refresh();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="Pliki XML" description="Pliki do 5 MB, dostępne tylko dla administratorów."
        actions={<Button variant="contained" startIcon={<UploadRounded />} loading={busy} loadingPosition="start" onClick={() => input.current?.click()}>Dodaj plik</Button>} />
      <input ref={input} type="file" hidden accept=".xml,text/xml,application/xml" data-testid="xml"
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} />
      <Section flush>
        <QueryView query={list}>
          {(rows) => (
            <DataTable rows={rows} empty="Nie ma jeszcze żadnych plików." initialSort={{ id: 'id', direction: 'desc' }} columns={[
              { id: 'id', label: 'Nr', from: 'sm', value: (row) => row.id, render: (row) => row.id },
              { id: 'name', label: 'Nazwa', value: (row) => row.name, render: (row) => <strong style={{ overflowWrap: 'anywhere' }}>{row.name}</strong> },
              {
                id: 'actions', label: '', align: 'right', render: (row) => (
                  <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'flex-end', alignItems: 'flex-end' }}>
                    <Button size="small" onClick={() => setPreview(row)}>Podgląd</Button>
                    <DownloadButton size="small" url={files.xml(row.id)} fallbackName={row.name}>Pobierz</DownloadButton>
                    <Button size="small" color="error" onClick={() => setDeleting(row)}>Usuń</Button>
                  </Stack>
                ),
              },
            ]} />
          )}
        </QueryView>
      </Section>
      {preview && <Preview file={preview} onClose={() => setPreview(null)} />}
      {deleting && <ConfirmDialog danger title="Usunąć plik?" text={`Plik „${deleting.name}” zostanie trwale usunięty.`} confirmLabel="Usuń plik" onClose={() => setDeleting(null)}
        onConfirm={async () => { await xmlApi.remove(deleting.id); notify.success('Plik został usunięty.'); await refresh(); }} />}
    </>
  );
}

function Preview({ file, onClose }: { file: XmlInfo; onClose: () => void }) {
  const json = useQuery({ queryKey: ['xml', file.id], queryFn: () => xmlApi.asJson(file.id) });
  return (
    <Dialog open onClose={onClose} maxWidth="md">
      <DialogTitle>{file.name}</DialogTitle>
      <DialogContent>
        <QueryView query={json}>
          {(content) => <Box component="pre" sx={{ m: 0, p: 2, bgcolor: 'background.default', borderRadius: 2, overflow: 'auto', fontSize: 13 }}>{JSON.stringify(content, null, 2)}</Box>}
        </QueryView>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Zamknij</Button></DialogActions>
    </Dialog>
  );
}
