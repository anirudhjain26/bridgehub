import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Helper function to extract error message
export const getErrorMessage = (error: any): string => {
  if (error.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (typeof detail === 'string') {
      return detail;
    } else if (typeof detail === 'object' && detail.msg) {
      return detail.msg;
    } else if (Array.isArray(detail)) {
      return detail.map((item: any) => item.msg || 'Unknown error').join(', ');
    }
  }
  
  // Handle validation errors
  if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    const validationErrors = error.response.data.errors
      .map((err: any) => `${err.field}: ${err.message}`)
      .join(', ');
    return validationErrors;
  }
  
  return error.message || 'An unexpected error occurred';
};

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Game {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface Hand {
  id: string;
  game_id: string;
  board_number: number;
  dealer: string;
  vulnerability: string;
}

export interface Result {
  id: string;
  hand_id: string;
  ns_pair: string;
  ew_pair: string;
  contract: string;
  declarer: string;
  result: number;
  score_ns: number;
  score_ew: number;
  entered_by: string;
}

export interface GameAnalytics {
  game_id: string;
  pairs: Array<{
    pair: string;
    total_mp: number;
    rank: number;
  }>;
  total_boards: number;
}

// Auth API
export const authAPI = {
  signup: (data: { name: string; email: string; password: string }) =>
    api.post<User>('/signup', data),
  
  login: (data: { email: string; password: string }) =>
    api.post<{ access_token: string; token_type: string }>('/login', data),

  me: () => api.get<User>('/me'),
};

// Games API
export const gamesAPI = {
  create: (data: { name: string }) =>
    api.post<Game>('/games', data),
  
  list: () =>
    api.get<Game[]>('/games'),
  
  get: (id: string) =>
    api.get<Game>(`/games/${id}`),
  
  createHands: (gameId: string, hands: Array<{
    board_number: number;
    dealer: string;
    vulnerability: string;
  }>) =>
    api.post<Hand[]>(`/games/${gameId}/hands`, hands),
  
  deleteHand: (handId: string) => api.delete(`/hands/${handId}`),
  
  getHands: (gameId: string) =>
    api.get<Hand[]>(`/games/${gameId}/hands`),

  downloadCsv: async (gameId: string) => {
    const resp = await api.get(`/games/${gameId}/export.csv`, { responseType: 'blob' });
    const blob = new Blob([resp.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game_${gameId}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  
  createShareLink: (gameId: string) => api.post<{url: string}>(`/games/${gameId}/share`),
  
  getPublicGame: (gameId: string, token: string) => api.get(`/public/games/${gameId}?t=${encodeURIComponent(token)}`),
};

// Results API
export const resultsAPI = {
  submit: (handId: string, data: {
    ns_pair: string;
    ew_pair: string;
    contract: string;
    declarer: string;
    result: number;
  }) =>
    api.post<Result>(`/hands/${handId}/results`, data),
  
  getHandResults: (handId: string) =>
    api.get<Result[]>(`/hands/${handId}/results`),
};

// Analytics API
export const analyticsAPI = {
  getGameAnalytics: (gameId: string, mode: 'mp' | 'imps' = 'mp') =>
    api.get<GameAnalytics>(`/games/${gameId}/analytics`, { params: { mode } }),
  
  getAdvancedAnalytics: (gameId: string) =>
    api.get(`/games/${gameId}/analytics/advanced`),
  
  getHandAnalytics: (handId: string) =>
    api.get(`/hands/${handId}/analytics`),
  
  getVulnerabilityAnalytics: (gameId: string) =>
    api.get(`/games/${gameId}/analytics/vulnerability`),
};

export default api;
