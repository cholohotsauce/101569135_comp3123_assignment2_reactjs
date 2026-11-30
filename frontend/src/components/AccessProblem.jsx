import { Alert, AlertTitle, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { getErrorMessage } from '../utils/errors';

// Friendly screen for an employee the user cannot open: invalid id, not found,
// or (403) an employee that belongs to another user.
export default function AccessProblem({ error, onRetry }) {
  const status = error?.response?.status;
  const title =
    status === 403 ? 'Access denied' : status === 404 || status === 400 ? 'Employee not found' : 'Could not load employee';
  const message =
    status === 400 ? 'This employee link is not valid.' : getErrorMessage(error);
  return (
    <Box sx={{ maxWidth: 640, mx: 'auto', py: 4 }}>
      <Alert severity={status === 403 ? 'warning' : 'error'} role="alert">
        <AlertTitle>{title}</AlertTitle>
        {message}
      </Alert>
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <Button component={RouterLink} to="/employees" variant="contained">
          Back to employees
        </Button>
        {!error?.response && onRetry && <Button onClick={onRetry}>Retry</Button>}
      </Box>
    </Box>
  );
}
