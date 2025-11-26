const API_BASE = '/api';

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  provider: string;
}

export interface DebugInfo {
  session: {
    hasOAuthState: boolean;
    hasCodeVerifier: boolean;
  };
  auth: {
    hasToken: boolean;
    decoded: { userId: string; email: string } | null;
  };
  config: {
    hasGoogleClientId: boolean;
    redirectUri: string;
  };
}

export async function getDebugInfo(): Promise<DebugInfo> {
  const res = await fetch(`${API_BASE}/auth/debug`, { credentials: 'include' });
  return res.json();
}

export async function getCurrentUser(): Promise<User | null> {
  const res = await fetch(`${API_BASE}/user/me`, { credentials: 'include' });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

export function getGoogleLoginUrl(): string {
  return `${API_BASE}/auth/google`;
}
