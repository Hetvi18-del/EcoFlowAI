/**
 * Auth Context
 * Global authentication state management
 */
import { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import { authAPI } from '../services/api.service';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true,
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload.user, token: action.payload.token, isAuthenticated: true, loading: false };
    case 'LOGOUT':
      return { ...initialState, loading: false };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore session from localStorage
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('ecoflow_token');
      const userStr = localStorage.getItem('ecoflow_user');

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr);
          dispatch({ type: 'SET_USER', payload: { user, token } });
          // Validate token with backend
          const { data } = await authAPI.getMe();
          dispatch({ type: 'UPDATE_USER', payload: data.user });
        } catch {
          localStorage.clear();
          dispatch({ type: 'LOGOUT' });
        }
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };
    restoreSession();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('ecoflow_token', data.token);
    localStorage.setItem('ecoflow_refresh', data.refreshToken);
    localStorage.setItem('ecoflow_user', JSON.stringify(data.user));
    dispatch({ type: 'SET_USER', payload: { user: data.user, token: data.token } });
    toast.success(`Welcome back, ${data.user.name}!`);
    return data.user;
  }, []);

  const register = useCallback(async (formData) => {
    const { data } = await authAPI.register(formData);
    localStorage.setItem('ecoflow_token', data.token);
    localStorage.setItem('ecoflow_refresh', data.refreshToken);
    localStorage.setItem('ecoflow_user', JSON.stringify(data.user));
    dispatch({ type: 'SET_USER', payload: { user: data.user, token: data.token } });
    toast.success('Registration successful!');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem('ecoflow_token');
    localStorage.removeItem('ecoflow_refresh');
    localStorage.removeItem('ecoflow_user');
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully');
  }, []);

  const updateUser = useCallback((userData) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
    const currentUser = JSON.parse(localStorage.getItem('ecoflow_user') || '{}');
    localStorage.setItem('ecoflow_user', JSON.stringify({ ...currentUser, ...userData }));
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
