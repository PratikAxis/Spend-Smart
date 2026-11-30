import { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const formatAuthError = (error, fallbackMessage) => {
  if (!error.response) {
    return 'Unable to reach the backend server. Please wait a moment if it is waking up, or verify VITE_API_URL.';
  }
  const { status, data } = error.response;
  if (typeof data === 'string' || status === 404 || status === 405) {
    return 'Backend API endpoint was not found. Please verify VITE_API_URL points to your backend service.';
  }
  return data?.detail || fallbackMessage;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user profile on startup if token exists
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('spendsmart_token');
      if (token) {
        try {
          const response = await api.get('/users/me');
          setUser(response.data);
        } catch (error) {
          console.error('Failed to load user session', error);
          localStorage.removeItem('spendsmart_token');
        }
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const login = async (email, password) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const params = new URLSearchParams();
      params.append('username', normalizedEmail);
      params.append('password', password);

      const response = await api.post('/login', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const { access_token } = response.data;
      localStorage.setItem('spendsmart_token', access_token);
      localStorage.removeItem('spendsmart_is_guest');
      
      // Get user profile
      const userResponse = await api.get('/users/me');
      setUser(userResponse.data);
      return { success: true };
    } catch (error) {
      console.error('Login failed:', error);
      return { success: false, error: formatAuthError(error, 'Invalid email or password') };
    }
  };

  const register = async (name, email, password) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await api.post('/register', { name: name.trim(), email: normalizedEmail, password });
      // Log in automatically after registration
      return await login(normalizedEmail, password);
    } catch (error) {
      console.error('Registration failed:', error);
      return { success: false, error: formatAuthError(error, 'Failed to register account') };
    }
  };

  const logout = () => {
    localStorage.removeItem('spendsmart_token');
    localStorage.removeItem('spendsmart_is_guest');
    setUser(null);
  };

  const skipLogin = async () => {
    try {
      setLoading(true);
      const randomId = Math.floor(100000 + Math.random() * 900000);
      const guestEmail = `guest_${randomId}@spendsmart.ai`;
      const guestPassword = `GuestPass_${randomId}!`;
      
      await api.post('/register', { 
        name: 'Guest Student', 
        email: guestEmail, 
        password: guestPassword 
      });
      
      const result = await login(guestEmail, guestPassword);
      if (result.success) {
        localStorage.setItem('spendsmart_is_guest', 'true');
      }
      return result;
    } catch (error) {
      console.error('Failed to skip login:', error);
      return { success: false, error: formatAuthError(error, 'Failed to create guest session.') };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await api.put('/users/me', profileData);
      setUser(response.data);
      return { success: true };
    } catch (error) {
      console.error('Profile update failed:', error);
      return { success: false, error: error.response?.data?.detail || 'Failed to update profile' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, skipLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
