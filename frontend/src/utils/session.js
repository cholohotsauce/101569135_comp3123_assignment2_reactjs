// Session persistence in localStorage so the login survives a page refresh.
// Trade-off: any JavaScript on the page (e.g. an XSS bug) could read localStorage.
// An httpOnly cookie would hide the token from JS but needs CSRF protection. See README.
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
};

export const saveSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// Reads the "exp" claim (seconds) from the JWT payload. This only decodes, it does NOT verify;
// the backend always verifies the signature. Used to log out as soon as the token expires.
export const getTokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token) => {
  const exp = getTokenExpiry(token);
  return !exp || exp <= Date.now();
};
