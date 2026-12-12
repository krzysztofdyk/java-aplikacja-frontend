import { Box, Button, Card, CardContent, Grid, Link, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { files, imagesApi } from '../../api/endpoints';
import type { ImageInfo } from '../../api/types';
import { useNotify } from '../../components/Notifications';
import { useSecureImage } from '../../components/SecureImage';
import { ConfirmDialog, DownloadButton, EmptyState, PageHeader, QueryView } from '../../components/ui';
import { useRefresh } from '../../lib/useRefresh';

function Photo({ image, onDelete }: { image: ImageInfo; onDelete: () => void }) {
  const url = useSecureImage(image.id);
  return (
    <Card>
      <Box sx={{ height: 180, bgcolor: '#e9eeef', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
        {url && <Box component="img" src={url} alt={image.imageName} sx={{ width: '100%', height: 180, objectFit: 'contain' }} />}
      </Box>
      <CardContent>
        <Typography variant="body2" noWrap title={image.imageName} sx={{ fontWeight: 600 }}>{image.imageName}</Typography>
        <Link component={RouterLink} to={`/admin/konta/${image.accountId}`} variant="body2">Konto nr {image.accountId}</Link>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          <DownloadButton size="small" url={files.image(image.id)} fallbackName={image.imageName}>Pobierz</DownloadButton>
          <Button size="small" color="error" onClick={onDelete}>Usuń</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function ImagesPage() {
  const notify = useNotify();
  const refresh = useRefresh();
  const images = useQuery({ queryKey: ['images'], queryFn: imagesApi.list });
  const [deleting, setDeleting] = useState<ImageInfo | null>(null);
  return (
    <>
      <PageHeader title="Zdjęcia" description="Zdjęcia profilowe wszystkich kont. Nowe dodasz na stronie konta." />
      <QueryView query={images}>
        {(list) => list.length === 0 ? <EmptyState text="Nikt nie dodał jeszcze zdjęcia." /> : (
          <Grid container spacing={2.5}>
            {list.map((image) => <Grid key={image.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}><Photo image={image} onDelete={() => setDeleting(image)} /></Grid>)}
          </Grid>
        )}
      </QueryView>
      {deleting && <ConfirmDialog danger title="Usunąć zdjęcie?" text={`${deleting.imageName}, konto nr ${deleting.accountId}.`} confirmLabel="Usuń zdjęcie" onClose={() => setDeleting(null)}
        onConfirm={async () => { await imagesApi.remove(deleting.id); notify.success('Zdjęcie zostało usunięte.'); await refresh(); }} />}
    </>
  );
}
