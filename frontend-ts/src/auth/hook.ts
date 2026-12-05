import { useContext } from 'react';

import AuthContext from './contexts';
import type { AuthContextValue } from './contexts';

const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};

export default useAuth;
