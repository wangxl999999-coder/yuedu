import axios from 'axios';

const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

request.interceptors.response.use(
  (response) => {
    if (response.data.code === 0) {
      return response.data.data;
    }
    return Promise.reject(new Error(response.data.message || '请求失败'));
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('admin_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default request;

export const api = {
  login: (data: any) => request.post('/auth/login', data),
  getStats: () => request.get('/admin/stats'),
  getUsers: (params?: any) => request.get('/admin/users', { params }),
  getGoals: () => request.get('/goals'),
  createGoal: (data: any) => request.post('/goals', data),
  updateGoal: (id: number, data: any) => request.put(`/goals/${id}`, data),
  deleteGoal: (id: number) => request.delete(`/goals/${id}`),
  getBadges: () => request.get('/badges'),
  createBadge: (data: any) => request.post('/badges', data),
  updateBadge: (id: number, data: any) => request.put(`/badges/${id}`, data),
  getHomework: (params?: any) => request.get('/admin/homework', { params }),
  getSubmissions: (homeworkId: number) => request.get(`/homework/${homeworkId}/submissions`),
  reviewSubmission: (submissionId: number, data: any) =>
    request.post(`/admin/homework/submissions/${submissionId}/review`, data),
};
