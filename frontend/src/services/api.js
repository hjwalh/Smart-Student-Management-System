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
  getCurrentUser: () => api.get('/auth/me'),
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
  getById: (id) => api.get(`/teachers/${id}`),
  create: (data) => api.post('/teachers', data),
  update: (id, data) => api.put(`/teachers/${id}`, data),
  delete: (id) => api.delete(`/teachers/${id}`),
};

export const subjectService = {
  getAll: () => api.get('/subjects'),
  getById: (id) => api.get(`/subjects/${id}`),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`),
};

export const attendanceService = {
  getAll: (params) => api.get('/attendance', { params }),
  getByStudent: (studentId) => api.get(`/attendance/student/${studentId}`),
  record: (data) => api.post('/attendance', data),
  update: (id, data) => api.put(`/attendance/${id}`, data),
};

export const marksService = {
  getAll: () => api.get('/marks'),
  getByStudent: (studentId) => api.get(`/marks/student/${studentId}`),
  getByClass: (classId) => api.get(`/marks/class/${classId}`),
  add: (data) => api.post('/marks', data),
  update: (id, data) => api.put(`/marks/${id}`, data),
};

export const reportService = {
  getStudentReport: (studentId) => api.get(`/reports/student-report/${studentId}`),
  getClassReport: (classId) => api.get(`/reports/class-report/${classId}`),
  getInstitutionReport: () => api.get('/reports/institution-report'),
};

export const gradesService = {
  getScales: () => api.get('/grades/scales'),
  createScale: (data) => api.post('/grades/scales', data),
  updateScale: (id, data) => api.put(`/grades/scales/${id}`, data),
  deleteScale: (id) => api.delete(`/grades/scales/${id}`),
  getStudentGrades: (studentId, semester) => api.get(`/grades/student/${studentId}/${semester}`),
  getClassAverage: (classId) => api.get(`/grades/class/${classId}/average`),
};

export const analyticsService = {
  getDashboardStats: () => api.get('/analytics/dashboard/stats'),
  getAttendanceTrends: (params) => api.get('/analytics/attendance/trends', { params }),
  getClassPerformance: (classId) => api.get(`/analytics/class/${classId}/performance`),
  getStudentPerformance: (studentId) => api.get(`/analytics/student/${studentId}/performance`),
  getDepartmentStats: (departmentId) => api.get(`/analytics/department/${departmentId}/stats`),
};

export const pdfService = {
  downloadStudentGrades: (studentId, semester) =>
    api.get(`/pdf/student/${studentId}/grades/${semester}/pdf`, { responseType: 'blob' }),
  downloadStudentAttendance: (studentId, params) =>
    api.get(`/pdf/attendance/${studentId}/pdf`, { params, responseType: 'blob' }),
};

export const announcementsService = {
  getAll: (params) => api.get('/announcements', { params }),
  getById: (id) => api.get(`/announcements/${id}`),
  create: (data) => api.post('/announcements', data),
  update: (id, data) => api.put(`/announcements/${id}`, data),
  delete: (id) => api.delete(`/announcements/${id}`),
};

export default api;
