import { create } from 'zustand';
import type { AuthUser } from '../services/authService';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthStore {
  status: AuthStatus;
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
}

export const useAuthStore = create<AuthStore>()((set) => ({
  status: 'loading',
  user: null,
  setUser: (user) => set({ user, status: user ? 'signedIn' : 'signedOut' }),
}));
