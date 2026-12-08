import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'vidnotes_user';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [user]);

  function login({ email, password }) {
    if (!email?.trim() || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }
    const name = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_') || 'learner';
    const loggedInUser = {
      id: `user-${Date.now()}`,
      username: name,
      email: email.trim().toLowerCase(),
    };
    setUser(loggedInUser);
    return { ok: true, user: loggedInUser };
  }

  function signup({ username, email, password }) {
    if (!username?.trim() || !email?.trim() || !password) {
      return { ok: false, error: 'All fields are required.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    const newUser = {
      id: `user-${Date.now()}`,
      username: username.trim(),
      email: email.trim().toLowerCase(),
    };
    setUser(newUser);
    return { ok: true, user: newUser };
  }

  function logout() {
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
