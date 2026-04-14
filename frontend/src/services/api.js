import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Unwrap data and surface error messages
http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

export const jobsApi = {
  getJobs: (params) => http.get('/jobs', { params }),
  getStats: () => http.get('/jobs/stats'),
};

export const companiesApi = {
  getCompanies: (params) => http.get('/companies', { params }),
  getCompany: (id) => http.get(`/companies/${id}`),
  enrichCompany: (id) => http.post(`/companies/${id}/enrich`),
};

export const refreshApi = {
  getStatus: () => http.get('/refresh'),
  fetchJobs: () => http.post('/refresh/jobs'),
  enrichPending: () => http.post('/refresh/enrich'),
};

export default http;
