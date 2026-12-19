import { describe, expect, it } from 'vitest';
import { defaultDestination } from './useRoutePlanner';
import { describeRouteError } from '../mobile/lib/routes-view';

describe('defaultDestination', () => {
  it('uses a preset in Bengaluru', () => {
    const d = defaultDestination({ name: 'x', lat: 12.9716, lng: 77.5946 });
    expect(d.name).not.toBe('Nearby');
  });
  it('uses a point ~1.5 km north elsewhere', () => {
    const d = defaultDestination({ name: 'Delhi', lat: 28.6139, lng: 77.209 });
    expect(d.name).toBe('Nearby');
    expect(d.lat).toBeGreaterThan(28.6139);
    expect(d.lng).toBe(77.209);
  });
});

describe('describeRouteError', () => {
  it('explains a missing route service in development on 404', () => {
    const v = describeRouteError('Route request failed (404).');
    expect(v.kind).toBe('service-unavailable');
    expect(v.body).toMatch(/npm run dev:api/);
  });
});
