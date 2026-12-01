import { useEffect, useState, useSyncExternalStore } from 'react';
import type { RegistryId, RegistrySelection } from '../shared/registry-contracts';

let selection: RegistrySelection | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const getRegistrySelection = () => selection;
export const useRegistrySelection = () => useSyncExternalStore(subscribe, getRegistrySelection);

/** Only committed, newer server selections can replace this tab's context. */
export function adoptRegistrySelection(next: RegistrySelection): boolean {
  if (selection && BigInt(next.epoch) < BigInt(selection.epoch)) return false;
  if (selection?.epoch === next.epoch && selection.activeId === next.activeId) return false;
  selection = next;
  listeners.forEach(listener => listener());
  return true;
}

export class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
class RegistryContextChanged extends Error {}

function contextHeaders(context = selection): Record<string, string> {
  return context ? { 'x-registry-id': context.activeId, 'x-registry-epoch': context.epoch } : {};
}
async function responseValue<T>(response: Response): Promise<T> {
  const value = await response.json();
  if (!response.ok) throw new RequestError(value.error || `Request failed (${response.status})`, response.status);
  return value as T;
}
export async function fetchRegistrySelection(signal?: AbortSignal, passive = false): Promise<RegistrySelection> {
  const discover = async () => responseValue<RegistrySelection>(await fetch(passive ? '/api/registries?poll=1' : '/api/registries', { signal, cache: 'no-store' }));
  // Two fresh tabs must share the cookie before either starts loading records.
  if (!passive && navigator.locks) return navigator.locks.request('goacholi256-visitor', { signal }, discover);
  return discover();
}
export async function selectRegistry(actor: string, id: RegistryId): Promise<RegistrySelection> {
  await responseValue(await fetch('/api/registries/select', {
    method: 'POST', headers: { 'x-actor-id': actor, ...contextHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  }));
  // Another tab may have switched again while this response was in transit.
  return fetchRegistrySelection();
}

export async function request<T>(actor: string, path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const captured = selection;
  const response = await fetch(`/api${path}`, {
    method, headers: { 'x-actor-id': actor, ...contextHeaders(captured), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal,
  });
  const value = await response.json();
  if (selection?.epoch !== captured?.epoch || selection?.activeId !== captured?.activeId) throw new RegistryContextChanged('The registry changed before this operation completed.');
  if (response.ok && captured && (response.headers.get('x-registry-id') !== captured.activeId || response.headers.get('x-registry-epoch') !== captured.epoch)) throw new RegistryContextChanged('The response belongs to an earlier registry context.');
  if (!response.ok) throw new RequestError(value.error || `Request failed (${response.status})`, response.status);
  return value as T;
}

export function useResource<T>(actor: string, path: string, revision = 0, enabled = true, retainDuringRefresh = true) {
  const context = useRegistrySelection();
  const key = `${context?.activeId || 'fixture'}:${context?.epoch || ''}:${actor}:${path}:${retainDuringRefresh ? '' : revision}`;
  const [state, setState] = useState<{ key: string; data?: T; error?: string; errorStatus?: number; loading: boolean }>({ key, loading: true });
  useEffect(() => {
    if (!enabled) return;
    const abort = new AbortController();
    setState(current => current.key === key && current.data !== undefined ? { ...current, error: undefined } : { key, loading: true });
    request<T>(actor, path, 'GET', undefined, abort.signal)
      .then(data => { if (!abort.signal.aborted) setState({ key, data, loading: false }); })
      .catch((error: Error) => { if (!abort.signal.aborted && !(error instanceof RegistryContextChanged)) setState({ key, error: error.message, errorStatus: error instanceof RequestError ? error.status : undefined, loading: false }); });
    return () => abort.abort();
  }, [actor, path, revision, key, enabled]);
  return enabled && state.key === key ? state : { loading: true, data: undefined, error: undefined, errorStatus: undefined };
}
