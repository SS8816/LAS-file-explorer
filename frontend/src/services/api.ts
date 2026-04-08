import axios from 'axios';
import type {
  Well,
  WellCurve,
  WellData,
  InterpretationRequest,
  InterpretationResponse,
  ChatRequest,
  ChatResponse,
  User,
  AIUsage,
} from '../types';

const BASE_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/api', '')
  : 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to /login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────────────
export const login = async (email: string, password: string): Promise<string> => {
  const res = await api.post('/auth/login', { email, password });
  return res.data.access_token;
};

export const register = async (email: string, password: string): Promise<string> => {
  const res = await api.post('/auth/register', { email, password });
  return res.data.access_token;
};

export const getMe = async (): Promise<User> => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const getUsage = async (): Promise<AIUsage> => {
  const res = await api.get('/auth/usage');
  return res.data;
};

// ─── Wells ───────────────────────────────────────────────
export const uploadWellFile = async (file: File): Promise<{ well: { id: string } }> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/api/wells/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getAllWells = async (): Promise<Well[]> => {
  const res = await api.get('/api/wells');
  return res.data.wells;
};

export const getWellById = async (id: string): Promise<{ well: Well; curves: WellCurve[] }> => {
  const res = await api.get(`/api/wells/${id}`);
  return res.data;
};

export const getWellData = async (
  id: string,
  curves?: string[],
  startDepth?: number,
  endDepth?: number
): Promise<WellData> => {
  const params: Record<string, any> = {};
  if (curves && curves.length > 0) params.curves = curves.join(',');
  if (startDepth !== undefined) params.start_depth = startDepth;
  if (endDepth !== undefined) params.end_depth = endDepth;
  const res = await api.get(`/api/wells/${id}/data`, { params });
  return res.data;
};

export const interpretWellData = async (
  id: string,
  request: InterpretationRequest
): Promise<InterpretationResponse> => {
  const res = await api.post(`/api/wells/${id}/interpret`, request);
  return res.data;
};

export const chatWithWellData = async (
  id: string,
  request: ChatRequest
): Promise<ChatResponse> => {
  const res = await api.post(`/api/wells/${id}/chat`, request);
  return res.data;
};

export const deleteWell = async (id: string): Promise<void> => {
  await api.delete(`/api/wells/${id}`);
};

export const getCurveStatistics = async (wellId: string, curves?: string[]): Promise<any[]> => {
  const params: Record<string, any> = {};
  if (curves && curves.length > 0) params.curves = curves.join(',');
  const res = await api.get(`/api/wells/${wellId}/curves/statistics`, { params });
  return res.data;
};

export const generateInterpretation = interpretWellData;

export const getCurveHistogram = async (wellId: string, curve: string, bins: number = 50): Promise<{counts: number[], bin_edges: number[]}> => {
  const res = await api.get(`/api/wells/${wellId}/curves/${curve}/histogram`, { params: { bins } });
  return res.data;
};

export default api;