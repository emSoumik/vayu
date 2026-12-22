/** The admin panel's calls to /api/admin. The session is an HttpOnly cookie, so nothing secret is ever held here. */
import type {
  AdminAuthState,
  AdminState,
  CheckResult,
  CheckTarget,
  ControlSettings,
} from '../shared/control';

/** Any subset of the settings; the server merges it and checks every value. */
export type SettingsPatch = {
  [K in keyof ControlSettings]?: ControlSettings[K] extends object
    ? Partial<ControlSettings[K]>
    : ControlSettings[K];
};

export class SignedOutError extends Error {}

async function call<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' = 'GET',
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      ...(method === 'GET' ? {} : { body: JSON.stringify(body ?? {}) }),
    });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  const wait = Number(response.headers.get('retry-after'));
  if (response.status === 429)
    throw new Error(
      `Too many tries. Wait ${wait > 90 ? `${Math.ceil(wait / 60)} minutes` : 'a minute'} and try again.`,
    );
  if (response.status === 401 && path !== 'login') throw new SignedOutError();
  if (!response.ok)
    throw new Error(
      path === 'login'
        ? 'That password is not right.'
        : 'Vayu could not do that. Try again.',
    );
  return (await response.json()) as T;
}

export const admin = {
  session: () => call<{ auth: AdminAuthState }>('session'),
  login: (password: string) => call<unknown>('login', 'POST', { password }),
  logout: () => call<unknown>('logout', 'POST'),
  logoutAll: () => call<unknown>('logout-all', 'POST'),
  state: () => call<AdminState>('state'),
  save: (patch: SettingsPatch) => call<AdminState>('settings', 'PUT', patch),
  check: (target: CheckTarget) =>
    call<CheckResult>('check', 'POST', { target }),
  refreshStations: () =>
    call<{ ok: boolean; error?: string }>('stations/refresh', 'POST'),
};
