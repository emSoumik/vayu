import { describe, expect, it } from 'vitest';
import { onRequestGet } from '../../../../functions/api/geo';

const call = (cf?: Record<string, string>) =>
  onRequestGet({
    request: Object.assign(new Request('http://x/api/geo'), { cf }),
  });

describe('/api/geo', () => {
  it('returns the edge city', async () => {
    const res = call({
      city: 'Pune',
      region: 'Maharashtra',
      country: 'IN',
      latitude: '18.52',
      longitude: '73.85',
    });
    expect(await res.json()).toEqual({
      city: 'Pune',
      region: 'Maharashtra',
      country: 'IN',
      latitude: 18.52,
      longitude: 73.85,
      timezone: null,
    });
  });
  it('returns null without cf data', async () => {
    expect(await call().json()).toBeNull();
  });
});
