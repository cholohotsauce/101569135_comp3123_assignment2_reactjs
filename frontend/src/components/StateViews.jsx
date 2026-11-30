import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { getErrorMessage } from '../utils/errors';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, py: 8 }}>
      <CircularProgress size={28} />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <Paper sx={{ py: 8, px: 3, textAlign: 'center' }}>
      <Box component="img" src="/placeholder-avatar.svg" alt="" sx={{ width: 72, height: 72, borderRadius: '50%', mb: 2 }} />
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      {description && (
        <Typography color="text.secondary" sx={{ mb: action ? 3 : 0 }}>
          {description}
        </Typography>
      )}
      {action}
    </Paper>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load data' }) {
  return (
    <Alert
      severity="error"
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        )
      }
    >
      <strong>{title}.</strong> {getErrorMessage(error)}
    </Alert>
  );
}
