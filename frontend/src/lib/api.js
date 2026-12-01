import axios from 'axios';

// Same-origin in production (Express serves the build) and proxied by Vite in development.
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  timeout: 15000,
});

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export const session = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  get user() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  save(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

http.interceptors.request.use((config) => {
  const token = session.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

http.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = /\/auth\/(login|register)$/.test(error.config?.url || '');
    if (status === 401 && !isAuthCall) onUnauthorized();

    let message = error.response?.data?.message;
    if (!message) {
      message = error.code === 'ERR_NETWORK' || !error.response
        ? 'Cannot reach the server. Is the backend running?'
        : 'Something went wrong. Please try again.';
    }
    const err = new Error(message);
    err.status = status;
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (data) => http.post('/auth/login', data),
  requestPasswordReset: (email) => http.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => http.post('/auth/reset-password', { token, password }),
  register: (data) => http.post('/auth/register', data),
  logout: () => http.post('/auth/logout'),
  me: () => http.get('/auth/me'),
  updateProfile: (data) => http.put('/auth/me', data),
  changePassword: (data) => http.put('/auth/me/password', data),
  directory: () => http.get('/auth/directory'),
};

export const usersApi = {
  list: () => http.get('/auth/users'),
  create: (data) => http.post('/auth/users', data),
  update: (id, data) => http.put(`/auth/users/${id}`, data),
  remove: (id) => http.delete(`/auth/users/${id}`),
  setActive: (id, isActive) => http.patch(`/auth/users/${id}/status`, { isActive }),
};

export const projectsApi = {
  list: () => http.get('/projects/user-projects'),
  get: (id) => http.get(`/projects/${id}`),
  create: (data) => http.post('/projects/create', data),
  update: (id, data) => http.put(`/projects/${id}`, data),
  remove: (id) => http.delete(`/projects/${id}`),
  messages: (id) => http.get(`/projects/${id}/messages`),
  sendMessage: (id, text) => http.post(`/projects/${id}/messages`, { text }),
  meetingRoom: (id) => http.get(`/projects/${id}/meeting-room`),
};

export const tasksApi = {
  list: (params) => http.get('/tasks/all', { params }),
  byProject: (projectId) => http.get(`/tasks/project/${projectId}`),
  mine: () => http.get('/tasks/my-tasks'),
  get: (id) => http.get(`/tasks/${id}`),
  create: (data) => http.post('/tasks/create', data),
  update: (id, data) => http.put(`/tasks/${id}`, data),
  setStatus: (id, status) => http.put(`/tasks/${id}/status`, { status }),
  review: (id, decision, note) => http.post(`/tasks/${id}/review`, { decision, note }),
  remove: (id) => http.delete(`/tasks/${id}`),
  comment: (id, text) => http.post(`/tasks/${id}/comment`, { text }),
  deleteComment: (id, commentId) => http.delete(`/tasks/${id}/comment/${commentId}`),
};

export const activityApi = {
  recent: (limit = 50) => http.get('/activitylogs/recent', { params: { limit } }),
  byProject: (projectId) => http.get(`/activitylogs/project/${projectId}`),
};
