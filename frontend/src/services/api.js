import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (email, password, name, role) => 
    api.post('/auth/register', { email, password, name, role }),
};

export const studentService = {
  getAll: () => api.get('/students'),
  getById: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
};

export const teacherService = {
  getAll: () => api.get('/teachers'),
  create: (data) => api.post('/teachers', data),
  delete: (id) => api.delete(`/teachers/${id}`),
};

export const subjectService = {
  getAll: () => api.get('/subjects'),
  create: (data) => api.post('/subjects', data),
  delete: (id) => api.delete(`/subjects/${id}`),
};

export const attendanceService = {
  getAll: (params) => api.get('/attendance', { params }),
  getByStudent: (studentId) => api.get(`/attendance/student/${studentId}`),
  record: (data) => api.post('/attendance', data),
};

export const marksService = {
  getAll: () => api.get('/marks'),
  getByStudent: (studentId) => api.get(`/marks/student/${studentId}`),
  add: (data) => api.post('/marks', data),
};

export const reportService = {
  getStudentReport: (studentId) => api.get(`/reports/student-report/${studentId}`),
  getClassReport: (classId) => api.get(`/reports/class-report/${classId}`),
  getInstitutionReport: () => api.get('/reports/institution-report'),
};

export const analyticsService = {
  getDashboardStats: () => api.get('/analytics/dashboard/stats'),
  getAttendanceTrends: (params) => api.get('/analytics/attendance/trends', { params }),
  getClassPerformance: (classId) => api.get(`/analytics/class/${classId}/performance`),
  getStudentPerformance: (studentId) => api.get(`/analytics/student/${studentId}/performance`),
};

export const pdfService = {
  downloadStudentGrades: (studentId, semester) =>
    api.get(`/pdf/student/${studentId}/grades/${semester}/pdf`, { responseType: 'blob' }),
};

export const announcementsService = {
  getAll: (params) => api.get('/announcements', { params }),
  create: (data) => api.post('/announcements', data),
};

export default api;
