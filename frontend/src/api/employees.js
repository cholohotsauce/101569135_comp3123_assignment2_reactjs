import api from './client';

// Builds multipart/form-data when a picture is attached, otherwise sends JSON.
function toPayload(values, file, removePicture) {
  if (!file && !removePicture) return values;
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null) form.append(key, value);
  });
  if (file) form.append('profile_picture', file);
  if (removePicture) form.append('remove_picture', 'true');
  return form; // Axios sets the multipart Content-Type with boundary automatically
}

export const getEmployees = () => api.get('/emp/employees').then((r) => r.data);

// Server-side search (owner-scoped on the backend)
export const searchEmployees = ({ department, position }) => {
  const params = {};
  if (department) params.department = department;
  if (position) params.position = position;
  return api.get('/emp/employees/search', { params }).then((r) => r.data);
};

export const getEmployee = (id) => api.get(`/emp/employees/${id}`).then((r) => r.data);

export const createEmployee = ({ values, file }) =>
  api.post('/emp/employees', toPayload(values, file)).then((r) => r.data);

export const updateEmployee = ({ id, values, file, removePicture }) =>
  api.put(`/emp/employees/${id}`, toPayload(values, file, removePicture)).then((r) => r.data);

// Assignment 1 form: DELETE /employees?eid=xxx
export const deleteEmployee = (id) => api.delete('/emp/employees', { params: { eid: id } });
