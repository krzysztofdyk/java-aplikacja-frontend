import SearchRounded from '@mui/icons-material/SearchRounded';
import {
  Box, InputAdornment, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow,
  TableSortLabel, TextField, type Breakpoint,
} from '@mui/material';
import { useMemo, useState, type ReactNode } from 'react';
import { EmptyState } from './ui';

export interface Column<T> {
  id: string;
  label: string;
  render: (row: T) => ReactNode;
  /** Makes the column sortable. */
  value?: (row: T) => string | number | null;
  align?: 'right';
  /** Hidden on screens smaller than this. */
  from?: Breakpoint;
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  empty: string;
  initialSort: { id: string; direction: 'asc' | 'desc' };
  /** Text searched by the field above the table; without it there is no field. */
  searchText?: (row: T) => string;
  searchLabel?: string;
  filters?: ReactNode;
  onRowClick?: (row: T) => void;
}

const compare = (a: string | number | null, b: string | number | null) => {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pl');
};

/** Sorting, searching and paging happen here, because the backend sends whole lists. */
export function DataTable<T extends { id: number }>(props: Props<T>) {
  const { rows, columns, empty, initialSort, searchText, searchLabel = 'Szukaj', filters, onRowClick } = props;
  const [sort, setSort] = useState(initialSort);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const visible = useMemo(() => {
    const wanted = search.trim().toLocaleLowerCase('pl');
    const found = searchText && wanted ? rows.filter((row) => searchText(row).toLocaleLowerCase('pl').includes(wanted)) : [...rows];
    const value = columns.find((column) => column.id === sort.id)?.value;
    const sign = sort.direction === 'asc' ? 1 : -1;
    return value ? found.sort((a, b) => sign * (compare(value(a), value(b)) || a.id - b.id)) : found;
  }, [rows, columns, search, searchText, sort]);

  // The list may have become shorter after a filter or a deletion.
  const current = Math.min(page, Math.max(0, Math.ceil(visible.length / pageSize) - 1));
  const cellSx = (column: Column<T>) => (column.from ? { display: { xs: 'none', [column.from]: 'table-cell' } } : undefined);

  return (
    <Box>
      {(searchText || filters) && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ p: 2 }}>
          {searchText && (
            <TextField placeholder={searchLabel} value={search} onChange={(event) => setSearch(event.target.value)} sx={{ maxWidth: { sm: 340 } }}
              slotProps={{
                htmlInput: { 'aria-label': searchLabel },
                input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> },
              }} />
          )}
          {filters}
        </Stack>
      )}
      {visible.length === 0 ? <EmptyState text={search ? 'Nic nie pasuje do wyszukiwania.' : empty} /> : (
        <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell key={column.id} align={column.align} sx={cellSx(column)}
                      sortDirection={sort.id === column.id ? sort.direction : false}>
                      {column.value ? (
                        <TableSortLabel active={sort.id === column.id} direction={sort.id === column.id ? sort.direction : 'asc'}
                          onClick={() => setSort({ id: column.id, direction: sort.id === column.id && sort.direction === 'asc' ? 'desc' : 'asc' })}>
                          {column.label}
                        </TableSortLabel>
                      ) : column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.slice(current * pageSize, (current + 1) * pageSize).map((row) => (
                  <TableRow key={row.id} hover={!!onRowClick} sx={{ cursor: onRowClick ? 'pointer' : undefined }}
                    tabIndex={onRowClick ? 0 : undefined} onClick={() => onRowClick?.(row)}
                    onKeyDown={(event) => { if (event.key === 'Enter' && event.target === event.currentTarget) onRowClick?.(row); }}>
                    {columns.map((column) => <TableCell key={column.id} align={column.align} sx={cellSx(column)}>{column.render(row)}</TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {visible.length > 10 && (
            <TablePagination component="div" count={visible.length} page={current} rowsPerPage={pageSize} rowsPerPageOptions={[10, 25, 50]}
              onPageChange={(_, next) => setPage(next)}
              onRowsPerPageChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }} />
          )}
        </>
      )}
    </Box>
  );
}
