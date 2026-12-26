import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  constantZoneOffsetMs,
  formatInZone,
  lowerPeriod,
  hourStartOf,
  isSameLocalDay,
  isValidTimeZone,
  localDateKey,
  localHour,
  localHourString,
  shiftDateKey,
  startOfLocalDay,
  wallClockToEpoch,
  zoneOffsetMs,
} from './time';

const utc = (s: string) => Date.parse(s);

describe('zone offsets', () => {
  it('reads fixed and DST offsets', () => {
    expect(zoneOffsetMs(utc('2026-11-18T00:00:00Z'), 'Asia/Kolkata')).toBe(
      5.5 * HOUR_MS,
    );
    expect(zoneOffsetMs(utc('2026-01-10T12:00:00Z'), 'Europe/London')).toBe(0);
    expect(zoneOffsetMs(utc('2026-07-10T12:00:00Z'), 'Europe/London')).toBe(
      HOUR_MS,
    );
    expect(
      zoneOffsetMs(utc('2026-07-10T12:00:00Z'), 'America/Los_Angeles'),
    ).toBe(-7 * HOUR_MS);
    expect(
      zoneOffsetMs(utc('2026-12-10T12:00:00Z'), 'America/Los_Angeles'),
    ).toBe(-8 * HOUR_MS);
    expect(zoneOffsetMs(utc('2026-12-10T12:00:00Z'), 'Asia/Kathmandu')).toBe(
      5.75 * HOUR_MS,
    );
  });
  it('rejects unknown zones', () => {
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone(undefined)).toBe(false);
  });
  it('detects constant vs DST-spanning offset windows', () => {
    expect(
      constantZoneOffsetMs(
        utc('2026-11-10T00:00:00Z'),
        utc('2026-11-20T00:00:00Z'),
        'Asia/Kolkata',
      ),
    ).toBe(5.5 * HOUR_MS);
    expect(
      constantZoneOffsetMs(
        utc('2026-01-05T00:00:00Z'),
        utc('2026-01-15T00:00:00Z'),
        'Europe/London',
      ),
    ).toBe(0);
    expect(
      constantZoneOffsetMs(
        utc('2026-03-27T00:00:00Z'),
        utc('2026-04-02T00:00:00Z'),
        'Europe/London',
      ),
    ).toBeNull();
    expect(
      constantZoneOffsetMs(
        utc('2026-10-30T00:00:00Z'),
        utc('2026-11-04T00:00:00Z'),
        'America/Los_Angeles',
      ),
    ).toBeNull();
  });
});

describe('wall-clock to epoch', () => {
  it('resolves Kolkata hours to :30 UTC', () => {
    const e = wallClockToEpoch('2026-11-18T09:00', 'Asia/Kolkata')!;
    expect(e).toBe(utc('2026-11-18T03:30:00Z'));
    expect(e % HOUR_MS).not.toBe(0);
  });
  it('resolves London across DST', () => {
    expect(wallClockToEpoch('2026-03-28T12:00', 'Europe/London')).toBe(
      utc('2026-03-28T12:00:00Z'),
    );
    expect(wallClockToEpoch('2026-03-29T12:00', 'Europe/London')).toBe(
      utc('2026-03-29T11:00:00Z'),
    );
  });
  it('resolves Los Angeles on both sides of spring forward (2026-03-08)', () => {
    expect(wallClockToEpoch('2026-03-08T01:00', 'America/Los_Angeles')).toBe(
      utc('2026-03-08T09:00:00Z'),
    );
    expect(wallClockToEpoch('2026-03-08T03:00', 'America/Los_Angeles')).toBe(
      utc('2026-03-08T10:00:00Z'),
    );
    expect(wallClockToEpoch('2026-03-08T12:00', 'America/Los_Angeles')).toBe(
      utc('2026-03-08T19:00:00Z'),
    );
  });
  it('resolves Los Angeles on fall back (2026-11-01)', () => {
    expect(wallClockToEpoch('2026-11-01T00:00', 'America/Los_Angeles')).toBe(
      utc('2026-11-01T07:00:00Z'),
    );
    expect(wallClockToEpoch('2026-11-01T12:00', 'America/Los_Angeles')).toBe(
      utc('2026-11-01T20:00:00Z'),
    );
  });
  it('falls back to the provider offset for an unknown zone', () => {
    expect(wallClockToEpoch('2026-11-18T09:00', 'Nope/Zone', 3600)).toBe(
      utc('2026-11-18T08:00:00Z'),
    );
  });
});

describe('local calendar helpers', () => {
  it('reports hour and date in the place zone, not the device zone', () => {
    const e = utc('2026-11-18T22:00:00Z');
    expect(localHour(e, 'Asia/Kolkata')).toBe(3);
    expect(localDateKey(e, 'Asia/Kolkata')).toBe('2026-11-19');
    expect(localHour(e, 'America/Los_Angeles')).toBe(14);
    expect(localDateKey(e, 'America/Los_Angeles')).toBe('2026-11-18');
    expect(localDateKey(e, 'Pacific/Auckland')).toBe('2026-11-19');
  });
  it('is never the 24th hour at midnight', () => {
    expect(localHour(utc('2026-11-18T18:30:00Z'), 'Asia/Kolkata')).toBe(0);
  });
  it('compares local days', () => {
    expect(
      isSameLocalDay(
        utc('2026-11-18T18:40:00Z'),
        utc('2026-11-19T10:00:00Z'),
        'Asia/Kolkata',
      ),
    ).toBe(true);
    expect(
      isSameLocalDay(
        utc('2026-11-18T18:40:00Z'),
        utc('2026-11-19T10:00:00Z'),
        'UTC',
      ),
    ).toBe(false);
  });
  it('finds the start of the local hour, including half-hour zones', () => {
    const now = utc('2026-11-18T04:12:34.567Z');
    expect(hourStartOf(now, 'Asia/Kolkata')).toBe(utc('2026-11-18T03:30:00Z'));
    expect(hourStartOf(now, 'Europe/London')).toBe(utc('2026-11-18T04:00:00Z'));
  });
  it('finds local midnight and shifts date keys', () => {
    expect(startOfLocalDay('2026-11-18', 'Asia/Kolkata')).toBe(
      utc('2026-11-17T18:30:00Z'),
    );
    expect(shiftDateKey('2026-02-28', 1)).toBe('2026-03-01');
    expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('round trips a local hour string', () => {
    const e = utc('2026-11-18T03:30:00Z');
    expect(localHourString(e, 'Asia/Kolkata')).toBe('2026-11-18T09:00');
  });
  it('formats in the place zone and app language', () => {
    const e = utc('2026-11-18T03:30:00Z');
    expect(
      formatInZone(
        e,
        'Asia/Kolkata',
        { hour: 'numeric', minute: '2-digit', hour12: false },
        'en',
      ),
    ).toMatch(/09:00/);
    expect(
      formatInZone(
        e,
        'America/Los_Angeles',
        { hour: 'numeric', hour12: false },
        'en',
      ),
    ).toMatch(/19/);
    expect(
      formatInZone(e, 'Asia/Kolkata', { weekday: 'long' }, 'hi'),
    ).toBeTruthy();
  });
});

describe('lowerPeriod', () => {
  it('writes am and pm in lowercase, whatever the engine gives', () => {
    expect(lowerPeriod('4 PM')).toBe('4 pm');
    expect(lowerPeriod('10\u202fPM–12\u202fAM')).toBe('10\u202fpm–12\u202fam');
    expect(lowerPeriod('4 pm')).toBe('4 pm');
  });

  it('leaves other words alone', () => {
    expect(lowerPeriod('PM2.5 in AMBER')).toBe('PM2.5 in AMBER');
  });
});
