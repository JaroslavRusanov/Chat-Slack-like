import { createContext } from 'react';

export interface AuthContextValue {
  loggedIn: boolean;
  logIn: () => void;
  logOut: () => void;
  initLoggedIn: () => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export default AuthContext;
