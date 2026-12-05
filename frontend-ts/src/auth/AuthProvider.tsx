import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useAppSelector } from '../store/hooks';
import { tokenSelector } from '../store/Slices/authToken';
import AuthContext from './contexts';

const AuthProvider = ({ children }: PropsWithChildren) => {
  const currentToken = useAppSelector(tokenSelector);
  const localStorageToken = localStorage.getItem('token');

  const initLoggedIn = (): boolean => {
    if (localStorageToken && localStorageToken === currentToken) {
      return true;
    }
    return false;
  };

  const [loggedIn, setLoggedIn] = useState<boolean>(initLoggedIn());
  const logIn = () => setLoggedIn(true);
  const logOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    setLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{
      loggedIn,
      logIn,
      logOut,
      initLoggedIn,
    }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
