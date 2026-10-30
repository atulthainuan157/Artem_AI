import { create } from 'zustand';
import api, { getAccessToken, getRefreshToken, setAuthTokens, clearAuthTokens } from '@/lib/api';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  profileImage?: string;
  targetRole?: string;
  experienceLevel?: string;
  bio?: string;
  preferredTechnologies?: string[];
  isProfileCompleted?: boolean;
  hasUploadedResume?: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: { name: string; email: string; password: string; targetRole?: string; experienceLevel?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  deleteAccount: (password: string) => Promise<{ success: boolean; message: string }>;
  setUser: (user: User) => void;
  updateUser: (partial: Partial<User>) => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // starts true so we can check session on mount
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user, accessToken, refreshToken } = res.data.data;
      setAuthTokens(accessToken, refreshToken);
      set({ user, isAuthenticated: true, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      const message = err.response?.data?.error?.message || 'Login failed';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/register', data);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuthTokens(accessToken, refreshToken);
      set({ user, isAuthenticated: true, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      const message = err.response?.data?.error?.message || 'Registration failed';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  logout: async () => {
    const refreshToken = getRefreshToken();
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // ignore — clear local state regardless
    } finally {
      clearAuthTokens();
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  checkSession: async () => {
    const accessToken = getAccessToken();
    const refreshToken = getRefreshToken();

    // If there are no stored tokens, the user is a guest.
    // Skip network request so unauthenticated guests on the landing page get zero 401 console errors.
    if (!accessToken && !refreshToken) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      const res = await api.get('/auth/me');
      set({ user: res.data.data, isAuthenticated: true, isLoading: false });
    } catch {
      // If /auth/me failed and interceptor couldn't refresh (e.g. both tokens expired)
      clearAuthTokens();
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      return { success: true, message: res.data.message || 'Password changed successfully' };
    } catch (err: any) {
      const message = err.response?.data?.error?.message || 'Failed to change password';
      return { success: false, message };
    }
  },

  deleteAccount: async (password) => {
    try {
      await api.delete('/users/me', { data: { password } });
      clearAuthTokens();
      set({ user: null, isAuthenticated: false });
      return { success: true, message: 'Account deleted successfully' };
    } catch (err: any) {
      const message = err.response?.data?.error?.message || 'Failed to delete account';
      return { success: false, message };
    }
  },

  setUser: (user) => set({ user }),
  updateUser: (partial) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : null,
    })),
  setLoading: (isLoading) => set({ isLoading }),
  clearError: () => set({ error: null }),
}));

// Listen for global auth expiration events from api interceptor
if (typeof window !== 'undefined') {
  window.addEventListener('artem:auth-expired', () => {
    clearAuthTokens();
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  });
}
