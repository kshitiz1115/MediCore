import axios from 'axios';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' }
});

export const api = {
  dashboard: () => http.get('/dashboard').then(({ data }) => data.data),
  list: (resource, search = '') => http.get(`/resource/${resource}`, { params: search ? { search } : {} }).then(({ data }) => data.data),
  create: (resource, payload) => http.post(`/resource/${resource}`, payload).then(({ data }) => data.data),
  update: (resource, id, payload) => http.put(`/resource/${resource}/${id}`, payload).then(({ data }) => data.data),
  remove: (resource, id) => http.delete(`/resource/${resource}/${id}`).then(({ data }) => data.data),
  prescriptionItems: id => http.get(`/prescriptions/${id}/items`).then(({ data }) => data.data)
};

export function errorMessage(error) {
  return error.response?.data?.error || error.message || 'The request could not be completed.';
}
