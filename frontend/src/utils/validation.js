// Client-side validation mirrors the backend rules for better UX.
// The backend is still the source of truth and validates everything again.
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const USERNAME_REGEX = /^[A-Za-z0-9_.-]{3,30}$/;

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateSignup({ username, email, password, confirmPassword }) {
  const errors = {};
  if (!username.trim()) errors.username = 'Username is required';
  else if (!USERNAME_REGEX.test(username.trim()))
    errors.username = 'Use 3-30 letters, numbers, dots, dashes or underscores';
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  else if (!PASSWORD_REGEX.test(password))
    errors.password = 'At least 8 characters, with at least one letter and one number';
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateLogin({ identifier, password }) {
  const errors = {};
  if (!identifier.trim()) errors.identifier = 'Username or email is required';
  else if (identifier.includes('@') && !EMAIL_REGEX.test(identifier.trim()))
    errors.identifier = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateEmployee(v) {
  const errors = {};
  const requiredText = { first_name: 'First name', last_name: 'Last name', position: 'Position', department: 'Department' };
  Object.entries(requiredText).forEach(([key, label]) => {
    if (!v[key]?.trim()) errors[key] = `${label} is required`;
    else if (v[key].trim().length > 50) errors[key] = `${label} must be at most 50 characters`;
  });
  if (!v.email?.trim()) errors.email = 'Email is required';
  else if (!EMAIL_REGEX.test(v.email.trim())) errors.email = 'Enter a valid email address';
  const salary = Number(v.salary);
  if (v.salary === '' || v.salary === null || v.salary === undefined) errors.salary = 'Salary is required';
  else if (!Number.isFinite(salary) || salary <= 0) errors.salary = 'Salary must be a positive number';
  if (!v.date_of_joining) errors.date_of_joining = 'Date of joining is required';
  else if (Number.isNaN(Date.parse(v.date_of_joining))) errors.date_of_joining = 'Enter a valid date';
  return errors;
}

// Returns an error message, or null when the file is acceptable.
export function validateImage(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Only JPEG, PNG or WebP images are allowed.';
  if (file.size > MAX_IMAGE_BYTES) return 'Image is too large. Maximum size is 2 MB.';
  return null;
}
