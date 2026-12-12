import CottageRounded from '@mui/icons-material/CottageRounded';
import { Box } from '@mui/material';

const tones = [['#d9ebe7', '#0f766e'], ['#f6e7d3', '#a15c10'], ['#dde7f1', '#2b5f8c'], ['#e9e4ef', '#64508a']];

/** The backend keeps no photos of houses, so this is openly a symbol, not a picture. */
export function HouseCover({ id, height }: { id: number; height: number }) {
  const [background, color] = tones[id % tones.length];
  return <Box aria-hidden sx={{ height, display: 'grid', placeItems: 'center', bgcolor: background, color, '& svg': { fontSize: height * 0.42 } }}><CottageRounded /></Box>;
}
