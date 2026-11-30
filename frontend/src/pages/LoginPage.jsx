import { useState } from 'react';
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import AuthCard from '../components/AuthCard';
import PasswordField from '../components/PasswordField';
import { login as loginRequest } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { validateLogin } from '../utils/validation';
import { getErrorMessage } from '../utils/errors';

export default function LoginPage() {
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();
  const notice = location.state?.message; // e.g. "Your session has expired"

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const v = validateLogin(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSubmitting(true);
    try {
      const data = await loginRequest({ identifier: form.identifier.trim(), password: form.password });
      login(data.token, data.user); // token saved to localStorage (never logged)
      enqueueSnackbar(`Welcome back, ${data.user.username}!`, { variant: 'success' });
      navigate('/employees', { replace: true }); // spec: after login go to the Employee List
    } catch (err) {
      // 401 invalid credentials, 400 validation, 429 rate limit, network errors
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Log in" subtitle="Use your username or email address.">
      <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
        {notice && !serverError && <Alert severity="info">{notice}</Alert>}
        {serverError && (
          <Alert severity="error" role="alert">
            {serverError}
          </Alert>
        )}
        <TextField
          id="identifier"
          name="identifier"
          label="Username or email"
          value={form.identifier}
          onChange={handleChange}
          error={Boolean(errors.identifier)}
          helperText={errors.identifier || ' '}
          autoComplete="username"
          autoFocus
          required
          fullWidth
        />
        <PasswordField
          id="password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          error={Boolean(errors.password)}
          helperText={errors.password || ' '}
          autoComplete="current-password"
          required
          fullWidth
        />
        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
        <Typography variant="body2" textAlign="center">
          No account yet?{' '}
          <Link component={RouterLink} to="/signup">
            Sign up
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
