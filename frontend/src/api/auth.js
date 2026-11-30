import api from './client';

export const signup = (data) => api.post('/user/signup', data).then((r) => r.data);

// identifier can be a username or an email address
export const login = ({ identifier, password }) => {
  const body = identifier.includes('@') ? { email: identifier, password } : { username: identifier, password };
  return api.post('/user/login', body).then((r) => r.data);
};
