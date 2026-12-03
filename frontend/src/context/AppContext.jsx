import { useEffect, useState } from 'react';
import { AuthContext } from './useApp';
import { authService } from '../services/authService';
import { TOKEN_KEY } from '../services/api';
import { useResource } from '../hooks/useResource';

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [session, setSession] = useState(null);
  const knownUser = session?.token === token ? session.user : null;
  const restore = useResource(token && !knownUser ? authService.me : null, token);
  useEffect(() => {
    const syncSession = (event) => {
      if (event.key === TOKEN_KEY || event.key === null) {
        setSession(null);
        setToken(localStorage.getItem(TOKEN_KEY));
      }
    };
    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);

  async function login(credentials) {
    const { user, access_token } = await authService.login(credentials);
    localStorage.setItem(TOKEN_KEY, access_token);
    setSession({ user, token: access_token });
    setToken(access_token);
    return user;
  }

  async function logout() {
    await authService.logout();
    if (localStorage.getItem(TOKEN_KEY) === token) {
      localStorage.removeItem(TOKEN_KEY);
      setSession(null);
      setToken(null);
    }
  }

  return <AuthContext.Provider value={{ currentUser: knownUser || restore.data, restore, login, logout }}>
    {children}
  </AuthContext.Provider>;
}
