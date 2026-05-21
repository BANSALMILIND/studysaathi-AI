import axios from 'axios';

const API = axios.create({ baseURL: process.env.REACT_APP_API_URL });

// Attach token to every request automatically
API.interceptors.request.use((req) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) {
    req.headers.Authorization = `Bearer ${user.token}`;
  }
  return req;
});

// AUTH
export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getProfile = () => API.get('/auth/profile');

// CURRICULUM
export const uploadCurriculum = (data) => API.post('/curriculum/upload', data);
export const getMyCurriculums = () => API.get('/curriculum/my');
export const deleteCurriculum = (id) => API.delete(`/curriculum/${id}`);

// AI
export const generateNotes = (data) => API.post('/ai/notes', data);
export const generateTest = (data) => API.post('/ai/test', data);
export const generateAssignment = (data) => API.post('/ai/assignment', data);
export const solveDoubt = (data) => API.post('/ai/doubt', data);
export const gradeSubmission = (data) => API.post('/ai/grade', data);
export const getMySubmissions = () => API.get('/ai/submissions');

// SESSIONS
export const createSession = (data) => API.post('/session/create', data);
export const joinSession = (data) => API.post('/session/join', data);
export const getSession = (id) => API.get(`/session/${id}`);
export const getMySessions = () => API.get('/session/my');
export const endSession = (id) => API.put(`/session/${id}/end`);
