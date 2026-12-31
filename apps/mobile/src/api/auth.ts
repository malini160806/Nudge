import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { api } from './client';
import { tokenStorage } from './tokenStorage';

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
}

interface AuthResponse {
  user: AuthUser;
  tokens: { accessToken: string; refreshToken: string; accessTokenExpiresIn: string };
}

export const authApi = {
  async loginWithGoogle(idToken: string, timezone: string) {
    const res = await api.post<AuthResponse>('/auth/google', { idToken, timezone }, { skipAuth: true });
    await tokenStorage.setTokens(res.tokens.accessToken, res.tokens.refreshToken);
    return res.user;
  },

  async register(email: string, password: string, name: string | undefined, timezone: string) {
    const res = await api.post<AuthResponse>('/auth/register', { email, password, name, timezone }, { skipAuth: true });
    await tokenStorage.setTokens(res.tokens.accessToken, res.tokens.refreshToken);
    return res.user;
  },

  async login(email: string, password: string) {
    const res = await api.post<AuthResponse>('/auth/login', { email, password }, { skipAuth: true });
    await tokenStorage.setTokens(res.tokens.accessToken, res.tokens.refreshToken);
    return res.user;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      // Best-effort: clears Play Services' remembered account too, so a password
      // user never touches this and a Google user gets the account picker again
      // next time rather than a silent re-sign-in. Never let this block logout.
      await GoogleSignin.signOut().catch(() => undefined);
      await tokenStorage.clear();
    }
  },

  async me() {
    return api.get<AuthUser & { timezone: string; preference: Record<string, unknown> }>('/users/me');
  },
};
