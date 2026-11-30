// Turns any Axios error into a short, friendly message. Never shows stack traces or raw objects.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Cannot reach the server. Check your connection or try again later.';
  }
  const { status, data } = error.response;
  const serverMessage = typeof data?.message === 'string' ? data.message : null;
  switch (status) {
    case 400:
      return serverMessage || 'Some of the information is invalid.';
    case 401:
      return serverMessage || 'Please log in again.';
    case 403:
      return 'You do not have permission to access this employee.';
    case 404:
      return serverMessage || 'Not found.';
    case 409:
      return serverMessage || 'This record already exists.';
    case 413:
      return 'The file is too large.';
    case 429:
      return serverMessage || 'Too many requests. Please wait a moment and try again.';
    default:
      return status >= 500 ? 'The server had a problem. Please try again later.' : serverMessage || fallback;
  }
}

// Field-level errors from the backend: [{ field, message }] -> { field: message }
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
}
