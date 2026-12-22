import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfig, peekConfig, resetConfigForTests } from './config';

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200 });

beforeEach(() => {
  localStorage.clear();
  resetConfigForTests();
});
afterEach(() => vi.unstubAllGlobals());

describe('getConfig', () => {
  it('falls back to defaults when /api/config is missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 404 })),
    );
    const c = await getConfig();
    expect(c.map.provider).toBe('auto');
    expect(c.routes.enabled).toBe(true);
  });
  it('validates what the server sends and keeps the last good copy', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      ok({
        map: { provider: 'openfreemap', cartoKey: 'k1' },
        stations: { lead: false },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const c = await getConfig();
    expect(c.map).toEqual({ provider: 'openfreemap', cartoKey: 'k1' });
    expect(c.stations.lead).toBe(false);
    resetConfigForTests();
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect((await getConfig()).map.provider).toBe('openfreemap');
    expect(peekConfig()?.map.cartoKey).toBe('k1');
  });
  it('rejects junk values', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(ok({ map: { provider: 'bing', cartoKey: 'a b!' } })),
    );
    const c = await getConfig();
    expect(c.map).toEqual({ provider: 'auto', cartoKey: '' });
  });
  it('shares one request and caches for a minute', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => ok({}));
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([getConfig(), getConfig()]);
    await getConfig();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
