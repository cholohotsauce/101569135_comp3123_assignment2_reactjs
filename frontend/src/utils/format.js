import { API_ORIGIN } from '../api/client';

const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
export const formatSalary = (value) => (typeof value === 'number' ? currency.format(value) : '—');

// Dates are stored as UTC midnight; format in UTC so the day never shifts by timezone.
export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : '—';

// "2024-03-01T00:00:00.000Z" -> "2024-03-01" for <input type="date">
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const PLACEHOLDER_AVATAR = '/placeholder-avatar.svg';

// The backend stores "/uploads/<file>"; images are served by the backend origin.
export const pictureUrl = (path) => (path ? `${API_ORIGIN}${path}` : PLACEHOLDER_AVATAR);

export const fullName = (e) => `${e.first_name} ${e.last_name}`;
