const url = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
export const configured = Boolean(url && key.startsWith('sb_publishable_'));

export type Session = { access_token: string; user: { app_metadata: Record<string, unknown> } };

export async function request<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('apikey', key);
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(url + path, { ...init, headers, cache: 'no-store' });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) throw new Error('Your session has expired. Sign out and sign in again.');
    throw new Error(result?.message ?? result?.msg ?? 'Request failed (' + response.status + ').');
  }
  return result as T;
}

export function signIn(email: string, password: string) {
  return request<Session>('/auth/v1/token?grant_type=password', undefined, {
    method: 'POST', body: JSON.stringify({ email, password }),
  });
}

export function rest<T>(token: string, path: string, query = '', init?: RequestInit) {
  return request<T>('/rest/v1/' + path + (query ? '?' + query : ''), token, init);
}
