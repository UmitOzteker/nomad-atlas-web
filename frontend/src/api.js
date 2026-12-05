import axios from 'axios';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

// Oturum: backend'in verdiği JWT ve kullanıcı özeti localStorage'da tutulur
export const loadSession = () => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    // Eski sürümden kalan token'sız kullanıcı kaydı geçersiz sayılır
    return token && user ? user : null;
  } catch {
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8081/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Her isteğe "Authorization: Bearer <token>" ekle
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token süresi dolduysa (401) oturumu kapat; App bu olayı dinleyip giriş sayfasına yönlendirir
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken) {
      clearSession();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
