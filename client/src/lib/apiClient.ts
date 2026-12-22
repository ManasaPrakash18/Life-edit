const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export interface ServerHealth {
  ok: boolean;
  phase: string;
  database: { status: 'awaiting_uri' | 'connected' | 'disconnected' | 'error'; error: string | null };
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function checkServerHealth(): Promise<ServerHealth | null> {
  try {
    return await apiRequest<ServerHealth>('/health');
  } catch {
    return null;
  }
}
