import { useState } from 'react';
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import AuthCard from '../components/AuthCard';
import PasswordField from '../components/PasswordField';
import { signup } from '../api/auth';
import { validateSignup } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errors';

export default function SignupPage() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const v = validateSignup(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSubmitting(true);
    try {
      await signup({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      enqueueSnackbar('Account created. Please log in.', { variant: 'success' });
      navigate('/login', { replace: true, state: { message: 'Account created. You can log in now.' } });
    } catch (err) {
      // 409 user already exists, 400 validation, 429 rate limit
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const textField = (name, label, props) => (
    <TextField
      id={name}
      name={name}
      label={label}
      value={form[name]}
      onChange={handleChange}
      error={Boolean(errors[name])}
      helperText={errors[name] || props?.helperText || ' '}
      required
      fullWidth
      {...props}
    />
  );

  return (
    <AuthCard title="Create an account" subtitle="Each account only sees the employees it creates.">
      <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
        {serverError && (
          <Alert severity="error" role="alert">
            {serverError}
          </Alert>
        )}
        {textField('username', 'Username', { autoComplete: 'username', autoFocus: true })}
        {textField('email', 'Email', { type: 'email', autoComplete: 'email' })}
        <PasswordField
          id="password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          error={Boolean(errors.password)}
          helperText={errors.password || 'At least 8 characters, with a letter and a number'}
          autoComplete="new-password"
          required
          fullWidth
        />
        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={Boolean(errors.confirmPassword)}
          helperText={errors.confirmPassword || ' '}
          autoComplete="new-password"
          required
          fullWidth
        />
        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </Button>
        <Typography variant="body2" textAlign="center">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Log in
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
