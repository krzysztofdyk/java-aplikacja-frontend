import { Alert, Stack, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import type { DateRange } from '../api/types';
import { nights, wholeNumber } from '../lib/format';
import { isNightTaken, stayProblem } from '../lib/stay';

export interface StayDraft { start: Dayjs | null; end: Dayjs | null }

const DAY = 'YYYY-MM-DD';

/** The dates ready to be sent, or null while something is missing or wrong. */
export function readStay({ start, end }: StayDraft, taken: DateRange[]): DateRange | null {
  if (!start?.isValid() || !end?.isValid()) return null;
  const stay = { startDate: start.format(DAY), endDate: end.format(DAY) };
  return stayProblem(stay, taken) ? null : stay;
}

interface Props {
  draft: StayDraft;
  onChange: (draft: StayDraft) => void;
  taken: DateRange[];
  price: number | null;
  /** A stay that has started must keep its first day. */
  startLocked?: boolean;
}

export function StayFields({ draft: { start, end }, onChange, taken, price, startLocked }: Props) {
  const complete = start?.isValid() && end?.isValid();
  const problem = complete ? stayProblem({ startDate: start!.format(DAY), endDate: end!.format(DAY) }, taken) : null;
  const count = complete ? end!.startOf('day').diff(start!.startOf('day'), 'day') : 0;
  return (
    <Stack spacing={2}>
      <DatePicker label="Przyjazd" value={start} disabled={startLocked} disablePast={!startLocked}
        shouldDisableDate={(day) => isNightTaken(day.format(DAY), taken)}
        onChange={(value) => onChange({ start: value, end: value?.isValid() && end && !end.isAfter(value, 'day') ? null : end })}
        slotProps={{ textField: { size: 'small', fullWidth: true } }} />
      <DatePicker label="Wyjazd" value={end} minDate={(start?.isValid() ? start : dayjs()).add(1, 'day')}
        shouldDisableDate={(day) => !!start?.isValid() && stayProblem({ startDate: start.format(DAY), endDate: day.format(DAY) }, taken) !== null}
        onChange={(value) => onChange({ start, end: value })}
        slotProps={{ textField: { size: 'small', fullWidth: true } }} />
      {problem && <Alert severity="warning">{problem}</Alert>}
      {!problem && count > 0 && price !== null && (
        <Typography data-testid="price" sx={{ fontWeight: 700 }}>
          {nights(count)} × {wholeNumber(price)} = {wholeNumber(count * price)}
        </Typography>
      )}
    </Stack>
  );
}
