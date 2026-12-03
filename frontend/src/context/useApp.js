import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export function useApp() {
  return useContext(AuthContext);
}
