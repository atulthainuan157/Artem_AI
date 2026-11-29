import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Local storage keys for token persistence
 */
const ACCESS_TOKEN_KEY = 'artem_access_token';
const REFRESH_TOKEN_KEY = 'artem_refresh_token';

export const getAccessToken = (): string | null => {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getRefreshToken = (): string | null => {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAuthTokens = (accessToken?: string | null, refreshToken?: string | null) => {
  try {
    if (accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    } else {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Storage access might be restricted in some iframe/privacy modes
  }
};

export const clearAuthTokens = () => {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // ignore
  }
};

/**
 * Resolves the base URL for API requests.
 * The development server proxies same-origin API requests. Published builds use the configured API URL.
 */
export const getApiBaseUrl = (): string => {
  const envUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').trim();
  if (import.meta.env.DEV || !envUrl) {
    return '/api';
  }
  const clean = envUrl.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
};

/**
 * Resolves full URL for server-uploaded assets (e.g. /uploads/...)
 */
export const getAssetUrl = (assetPath?: string | null): string => {
  if (!assetPath) return '';
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://') || assetPath.startsWith('blob:')) {
    return assetPath;
  }
  const envUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!import.meta.env.DEV && envUrl) {
    const origin = envUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');
    const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
    return `${origin}${cleanPath}`;
  }
  return assetPath;
};

const api = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Track if this is a session-check call to avoid redirect loops (kept for backward compatibility)
let isCheckingSession = false;

export function setCheckingSession(value: boolean) {
  isCheckingSession = value;
}

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      if (!config.headers) {
        config.headers = new axios.AxiosHeaders();
      }
      if (typeof (config.headers as any).set === 'function') {
        (config.headers as any).set('Authorization', `Bearer ${token}`);
      } else {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response Interceptor: Mutex/Queue for Seamless Token Refresh ──
interface QueuedRequest {
  resolve: (token: string) => void;
  reject: (error: any) => void;
}

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    // Only attempt refresh on 401 for non-auth endpoints that haven't already retried
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      !isCheckingSession
    ) {
      const currentRefreshToken = getRefreshToken();

      // If there is no refresh token stored, the user is not logged in.
      // Reject immediately to avoid firing useless refresh requests that log 401s.
      if (!currentRefreshToken) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Refresh already in progress: queue this request until refresh completes
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest._retry = true;
            if (originalRequest.headers) {
              if (typeof (originalRequest.headers as any).set === 'function') {
                (originalRequest.headers as any).set('Authorization', `Bearer ${newToken}`);
              } else {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshUrl = `${getApiBaseUrl()}/auth/refresh`;
        const res = await axios.post(
          refreshUrl,
          { refreshToken: currentRefreshToken },
          {
            headers: {
              'Content-Type': 'application/json',
              'x-refresh-token': currentRefreshToken,
            },
            withCredentials: true,
          },
        );

        const newAccessToken = res.data?.data?.accessToken;
        const newRefreshToken = res.data?.data?.refreshToken || currentRefreshToken;

        if (!newAccessToken) {
          throw new Error('No access token received from refresh endpoint');
        }

        setAuthTokens(newAccessToken, newRefreshToken);
        processQueue(null, newAccessToken);

        if (originalRequest.headers) {
          if (typeof (originalRequest.headers as any).set === 'function') {
            (originalRequest.headers as any).set('Authorization', `Bearer ${newAccessToken}`);
          } else {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
        }
        return api(originalRequest);
      } catch (refreshErr) {
        clearAuthTokens();
        processQueue(refreshErr, null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('artem:auth-expired'));
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
