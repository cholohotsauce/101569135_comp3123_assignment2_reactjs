import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, InputAdornment, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { validateEmployee, validateImage } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errors';
import { PLACEHOLDER_AVATAR, pictureUrl, toDateInput } from '../utils/format';

const DEPARTMENTS = ['Engineering', 'Sales', 'Marketing', 'Finance', 'Human Resources', 'Operations', 'Customer Support', 'Design'];

const EMPTY = { first_name: '', last_name: '', email: '', position: '', department: '', salary: '', date_of_joining: '' };

const fromEmployee = (e) =>
  e
    ? {
        first_name: e.first_name,
        last_name: e.last_name,
        email: e.email,
        position: e.position,
        department: e.department,
        salary: String(e.salary),
        date_of_joining: toDateInput(e.date_of_joining),
      }
    : EMPTY;

// Shared controlled form for Add and Update. Handles validation, picture choice and preview.
// onSubmit({ values, file, removePicture }) must return a promise; backend errors are shown inline.
export default function EmployeeForm({ initialEmployee, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => fromEmployee(initialEmployee));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef(null);

  // Free the object URL used for the preview when it changes / on unmount
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const handleFile = (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (!chosen) return;
    const problem = validateImage(chosen);
    if (problem) {
      setErrors((er) => ({ ...er, profile_picture: problem }));
      return;
    }
    setErrors((er) => ({ ...er, profile_picture: undefined }));
    setFile(chosen);
    setRemovePicture(false);
    setPreview(URL.createObjectURL(chosen));
  };

  const clearPicture = () => {
    setFile(null);
    setPreview(null);
    if (initialEmployee?.profile_picture) setRemovePicture(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateEmployee(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        position: values.position.trim(),
        department: values.department.trim(),
        salary: Number(values.salary),
      };
      await onSubmit({ values: payload, file, removePicture });
    } catch (err) {
      // Show backend validation messages next to the matching fields
      const fieldErrors = getFieldErrors(err);
      setErrors((er) => ({ ...er, ...fieldErrors }));
      if (err.response?.status !== 401) setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const currentPicture = preview || (!removePicture && initialEmployee?.profile_picture ? pictureUrl(initialEmployee.profile_picture) : null);

  const field = (name, label, props = {}) => (
    <TextField
      id={name}
      name={name}
      label={label}
      value={values[name]}
      onChange={handleChange}
      error={Boolean(errors[name])}
      helperText={errors[name] || props.helperText || ' '}
      fullWidth
      required
      {...props}
    />
  );

  return (
    <Paper component="form" onSubmit={handleSubmit} noValidate sx={{ p: { xs: 2, sm: 4 } }}>
      {formError && (
        <Alert severity="error" sx={{ mb: 3 }} role="alert">
          {formError}
        </Alert>
      )}
      <Grid container spacing={{ xs: 2, md: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack alignItems="center" spacing={2}>
            <Avatar
              src={currentPicture || PLACEHOLDER_AVATAR}
              alt={currentPicture ? 'Selected profile picture preview' : 'No profile picture'}
              sx={{ width: 140, height: 140, bgcolor: 'grey.200' }}
            />
            <input
              ref={fileInput}
              id="profile_picture"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleFile}
            />
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" startIcon={<PhotoCameraIcon />} onClick={() => fileInput.current?.click()}>
                {currentPicture ? 'Change picture' : 'Choose picture'}
              </Button>
              {currentPicture && (
                <Button color="error" onClick={clearPicture} aria-label="Remove picture" startIcon={<DeleteOutlineIcon />}>
                  Remove
                </Button>
              )}
            </Stack>
            <Typography variant="caption" color={errors.profile_picture ? 'error' : 'text.secondary'} role={errors.profile_picture ? 'alert' : undefined} textAlign="center">
              {errors.profile_picture || 'JPEG, PNG or WebP, up to 2 MB (optional)'}
            </Typography>
            {file && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: '100%' }}>
                Selected: {file.name}
              </Typography>
            )}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>{field('first_name', 'First name', { autoComplete: 'off', slotProps: { htmlInput: { maxLength: 50 } } })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{field('last_name', 'Last name', { autoComplete: 'off', slotProps: { htmlInput: { maxLength: 50 } } })}</Grid>
            <Grid size={12}>{field('email', 'Email', { type: 'email', autoComplete: 'off' })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{field('position', 'Position', { slotProps: { htmlInput: { maxLength: 50 } } })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field('department', 'Department', {
                select: true,
                children: [...new Set([...DEPARTMENTS, values.department].filter(Boolean))].map((d) => (
                  <MenuItem key={d} value={d}>
                    {d}
                  </MenuItem>
                )),
              })}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field('salary', 'Salary', {
                type: 'number',
                slotProps: {
                  input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
                  htmlInput: { min: 1, step: 'any', inputMode: 'decimal' },
                },
              })}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field('date_of_joining', 'Date of joining', { type: 'date', slotProps: { inputLabel: { shrink: true } } })}
            </Grid>
          </Grid>
        </Grid>
      </Grid>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 2, flexWrap: 'wrap' }}>
        <Button onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </Button>
      </Box>
    </Paper>
  );
}
