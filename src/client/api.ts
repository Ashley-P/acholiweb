import { useEffect, useState } from 'react';

export async function request<T>(actor: string, path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method, headers: { 'x-actor-id': actor, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal,
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || `Request failed (${response.status})`);
  return value as T;
}

export function useResource<T>(actor: string, path: string, revision = 0) {
  const key = `${actor}:${path}`;
  const [state, setState] = useState<{ key: string; data?: T; error?: string; loading: boolean }>({ key, loading: true });
  useEffect(() => {
    const abort = new AbortController();
    setState(current => current.key === key && current.data !== undefined ? { ...current, error: undefined } : { key, loading: true });
    request<T>(actor, path, 'GET', undefined, abort.signal)
      .then(data => { if (!abort.signal.aborted) setState({ key, data, loading: false }); })
      .catch((error: Error) => { if (!abort.signal.aborted) setState({ key, error: error.message, loading: false }); });
    return () => abort.abort();
  }, [actor, path, revision, key]);
  return state.key === key ? state : { loading: true, data: undefined, error: undefined };
}
