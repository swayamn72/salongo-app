import AsyncStorage from '@react-native-async-storage/async-storage';
import {store} from './store';
import {tokenStore} from './tokens';

const BUILT_IN = process.env.EXPO_PUBLIC_API_URL ?? '';
/** Test builds talk to a server on someone's own computer, whose address can change. */
export const TEST_BUILD = process.env.EXPO_PUBLIC_TEST_BUILD === '1';
const SERVER_KEY = 'salongo.server';
const TOKEN_KEY = 'salongo.token';
const OFFLINE = 'Could not reach SalonGo. Check your connection and try again.';

export class ApiError extends Error {
  constructor(message: string, readonly status = 0, readonly data: any = null) {super(message);}
}

export const server = store(BUILT_IN);
/** undefined until the saved sign-in has been read. */
export const session = store<string | null | undefined>(undefined);

export const restored = (async () => {
  if (TEST_BUILD) {
    const saved = await AsyncStorage.getItem(SERVER_KEY).catch(() => null);
    if (saved) server.set(saved);
  }
  session.set(await tokenStore.get(TOKEN_KEY).catch(() => null));
})();

export async function setServer(url: string) {
  const clean = url.trim().replace(/\/+$/, '');
  await setToken(null);
  server.set(clean || BUILT_IN);
  await AsyncStorage.setItem(SERVER_KEY, clean);
}

export async function setToken(token: string | null) {
  session.set(token);
  if (token) await tokenStore.set(TOKEN_KEY, token);
  else await tokenStore.clear(TOKEN_KEY);
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export async function call<T = any>(method: Method, path: string, body?: object | FormData): Promise<T> {
  await restored;
  const token = session.get();
  const stop = new AbortController();
  const form = body instanceof FormData;
  const timer = setTimeout(() => stop.abort(), form ? 60000 : 20000);
  let status = 0;
  let data: any = null;
  try {
    const res = await fetch(server.get() + path, {
      method, signal: stop.signal, credentials: 'omit',
      headers: {...(body && !form && {'Content-Type': 'application/json'}), ...(token && {Authorization: `Bearer ${token}`})},
      ...(body && {body: form ? body : JSON.stringify(body)}),
    });
    status = res.status;
    data = await res.json().catch(() => null);
  } catch {
    throw new ApiError(OFFLINE);
  } finally {clearTimeout(timer);}
  if (status === 401 && token && session.get() === token) await setToken(null);
  if (status < 200 || status > 299 || !data) throw new ApiError(status >= 500 || !data?.message ? 'Something went wrong at SalonGo. Please try again.' : data.message, status, data);
  return data;
}

export const get = async <T = any>(path: string): Promise<T> => (await call('GET', path)).data;
export const post = <T = any>(path: string, body?: object) => call<T>('POST', path, body ?? {});
export const put = <T = any>(path: string, body?: object) => call<T>('PUT', path, body ?? {});
export const query = (params: Record<string, string | number | undefined | null | false>) => {
  const parts = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
