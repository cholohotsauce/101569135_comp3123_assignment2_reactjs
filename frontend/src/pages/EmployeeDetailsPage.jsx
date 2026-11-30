import { useState } from 'react';
import { Avatar, Box, Button, Divider, Paper, Stack, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getEmployee } from '../api/employees';
import ConfirmDialog from '../components/ConfirmDialog';
import { LoadingState } from '../components/StateViews';
import AccessProblem from '../components/AccessProblem';
import useDeleteEmployee from '../hooks/useDeleteEmployee';
import { PLACEHOLDER_AVATAR, formatDate, formatSalary, fullName, pictureUrl } from '../utils/format';

function Detail({ label, value }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ wordBreak: 'break-word' }}>{value}</Typography>
    </Box>
  );
}

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const query = useQuery({ queryKey: ['employee', id], queryFn: () => getEmployee(id) });
  const deleteMutation = useDeleteEmployee({ onSuccess: () => navigate('/employees', { replace: true }) });

  if (query.isPending) return <LoadingState label="Loading employee…" />;
  // 400 invalid id, 403 another user's employee, 404 not found, network errors
  if (query.isError) return <AccessProblem error={query.error} onRetry={query.refetch} />;

  const e = query.data;
  return (
    <>
      <Button component={RouterLink} to="/employees" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        Back to employees
      </Button>
      <Paper sx={{ p: { xs: 2, sm: 4 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ xs: 'center', sm: 'center' }}>
          <Avatar
            src={pictureUrl(e.profile_picture)}
            alt={e.profile_picture ? `Profile picture of ${fullName(e)}` : 'No profile picture'}
            sx={{ width: 128, height: 128, bgcolor: 'grey.200' }}
            imgProps={{ onError: (ev) => { ev.currentTarget.src = PLACEHOLDER_AVATAR; } }}
          />
          <Box sx={{ flexGrow: 1, textAlign: { xs: 'center', sm: 'left' } }}>
            <Typography variant="h4" component="h1">
              {fullName(e)}
            </Typography>
            <Typography color="text.secondary" variant="h6">
              {e.position} · {e.department}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button component={RouterLink} to={`/employees/${e._id}/edit`} variant="contained" startIcon={<EditIcon />}>
              Update
            </Button>
            <Button color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => setConfirmOpen(true)}>
              Delete
            </Button>
          </Stack>
        </Stack>
        <Divider sx={{ my: 3 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="First name" value={e.first_name} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Last name" value={e.last_name} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Email" value={e.email} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Position" value={e.position} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Department" value={e.department} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Salary" value={formatSalary(e.salary)} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Date of joining" value={formatDate(e.date_of_joining)} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Record created" value={formatDate(e.created_at)} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Last updated" value={formatDate(e.updated_at)} /></Grid>
        </Grid>
      </Paper>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete employee?"
        message={`This permanently deletes ${fullName(e)} and their profile picture. This cannot be undone.`}
        loading={deleteMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate(e)}
      />
    </>
  );
}
