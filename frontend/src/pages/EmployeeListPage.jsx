import { useState } from 'react';
import { Box, Button, Chip, IconButton, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { Link as RouterLink } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getEmployees, searchEmployees } from '../api/employees';
import EmployeeTable from '../components/EmployeeTable';
import ConfirmDialog from '../components/ConfirmDialog';
import PageHeader from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import useDebounce from '../hooks/useDebounce';
import useDeleteEmployee from '../hooks/useDeleteEmployee';
import { fullName } from '../utils/format';

export default function EmployeeListPage() {
  const [search, setSearch] = useState({ department: '', position: '' });
  const [toDelete, setToDelete] = useState(null);

  // Wait 400 ms after typing stops before calling the search API
  const debounced = useDebounce({ department: search.department.trim(), position: search.position.trim() }, 400);
  const isSearching = Boolean(debounced.department || debounced.position);

  // Full list OR backend search (never filtered only in the browser). Both are owner-scoped on the server.
  const query = useQuery({
    queryKey: isSearching ? ['employees', 'search', debounced] : ['employees', 'list'],
    queryFn: () => (isSearching ? searchEmployees(debounced) : getEmployees()),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useDeleteEmployee({ onSuccess: () => setToDelete(null) });

  const handleSearchChange = (e) => setSearch((s) => ({ ...s, [e.target.name]: e.target.value }));
  const clearSearch = () => setSearch({ department: '', position: '' });
  const hasInput = Boolean(search.department || search.position);

  const clearAdornment = (name) =>
    search[name] ? (
      <InputAdornment position="end">
        <IconButton size="small" aria-label={`Clear ${name}`} onClick={() => setSearch((s) => ({ ...s, [name]: '' }))}>
          <ClearIcon fontSize="small" />
        </IconButton>
      </InputAdornment>
    ) : null;

  let content;
  if (query.isPending) content = <LoadingState label="Loading employees…" />;
  else if (query.isError) content = <ErrorState error={query.error} onRetry={query.refetch} title="Could not load employees" />;
  else if (!query.data.length && isSearching)
    content = (
      <EmptyState
        title="No matching employees"
        description="No employees match your search. Try a different department or position."
        action={<Button onClick={clearSearch}>Clear search</Button>}
      />
    );
  else if (!query.data.length)
    content = (
      <EmptyState
        title="No employees yet"
        description="Add your first employee to get started."
        action={
          <Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />}>
            Add employee
          </Button>
        }
      />
    );
  else content = <EmployeeTable employees={query.data} onDelete={setToDelete} caption={isSearching ? 'Search results' : 'Employees'} />;

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Only employees you created are shown."
        action={
          <Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />}>
            Add employee
          </Button>
        }
      />

      <Paper component="section" aria-label="Search employees" sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <TextField
            name="department"
            id="search-department"
            label="Search by department"
            placeholder="e.g. Engineering"
            value={search.department}
            onChange={handleSearchChange}
            size="small"
            fullWidth
            slotProps={{
              input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>, endAdornment: clearAdornment('department') },
              htmlInput: { maxLength: 50 },
            }}
          />
          <TextField
            name="position"
            id="search-position"
            label="Search by position"
            placeholder="e.g. Developer"
            value={search.position}
            onChange={handleSearchChange}
            size="small"
            fullWidth
            slotProps={{
              input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>, endAdornment: clearAdornment('position') },
              htmlInput: { maxLength: 50 },
            }}
          />
          <Button variant="outlined" onClick={clearSearch} disabled={!hasInput} sx={{ flexShrink: 0 }}>
            Clear search
          </Button>
        </Stack>
        {isSearching && query.data && (
          <Box sx={{ mt: 1.5, display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }} aria-live="polite">
            <Typography variant="body2" color="text.secondary">
              {query.data.length} result{query.data.length === 1 ? '' : 's'} for
            </Typography>
            {debounced.department && <Chip size="small" label={`Department: ${debounced.department}`} />}
            {debounced.position && <Chip size="small" label={`Position: ${debounced.position}`} />}
            {query.isFetching && <Typography variant="body2" color="text.secondary">Searching…</Typography>}
          </Box>
        )}
      </Paper>

      {content}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee?"
        message={toDelete ? `This permanently deletes ${fullName(toDelete)} and their profile picture. This cannot be undone.` : ''}
        loading={deleteMutation.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => deleteMutation.mutate(toDelete)}
      />
    </>
  );
}
