import { describe, expect, it } from 'vitest';
import { watchLinkState } from './watchLink';
import type { WatchHandoff } from './handoff';

const now = new Date('2026-11-18T10:00:00Z');
const ago = (s: number) => new Date(now.getTime() - s * 1000).toISOString();
const handoff = { routeId: 'r1', sentAt: ago(100) } as WatchHandoff;

describe('watchLinkState', () => {
  it('classifies heartbeat age', () => {
    expect(watchLinkState(now, null, null, null).status).toBe('never');
    expect(watchLinkState(now, 'junk', null, null).status).toBe('never');
    expect(watchLinkState(now, ago(5), null, null).status).toBe('connected');
    expect(watchLinkState(now, ago(120), null, null).status).toBe('recent');
    expect(watchLinkState(now, ago(3600), null, null).status).toBe('idle');
  });
  it('reports delivery only when ack matches the handoff', () => {
    const ok = { routeId: 'r1', at: ago(3) };
    expect(watchLinkState(now, ago(3), handoff, ok).delivered).toBe(true);
    expect(
      watchLinkState(now, ago(3), handoff, { ...ok, routeId: 'x' }).delivered,
    ).toBe(false);
    expect(watchLinkState(now, ago(3), null, ok).delivered).toBe(false);
    expect(watchLinkState(now, ago(3), handoff, null).lastSentAt).toBe(
      handoff.sentAt,
    );
  });
});
