import { describe, expect, it } from 'vitest';
import { CPCB_FIXTURE } from './fixtures/cpcbRecords';
import {
  parseCpcbRecords,
  parseIstTimestamp,
  nearestStation,
} from './cpcbFeed';

describe('parseIstTimestamp', () => {
  it('reads India wall-clock time', () => {
    expect(parseIstTimestamp('22-12-2026 19:00:00')).toBe(
      '2026-12-22T13:30:00.000Z',
    );
  });
  it('crosses midnight both ways', () => {
    expect(parseIstTimestamp('23-12-2026 00:15:00')).toBe(
      '2026-12-22T18:45:00.000Z',
    );
    expect(parseIstTimestamp('01-01-2027 03:00:00')).toBe(
      '2026-12-31T21:30:00.000Z',
    );
  });
  it('rejects NA, junk and dates that do not exist', () => {
    expect(parseIstTimestamp('NA')).toBeNull();
    expect(parseIstTimestamp('31-02-2026 10:00:00')).toBeNull();
    expect(parseIstTimestamp(undefined)).toBeNull();
  });
});

describe('parseCpcbRecords', () => {
  const stations = parseCpcbRecords(CPCB_FIXTURE);
  const by = (n: string) => stations.find((s) => s.name.startsWith(n));

  it('works Anand Vihar from sub-indices, not as µg/m³', () => {
    const s = by('Anand Vihar');
    expect(s).toMatchObject({
      indiaAqi: 352,
      dominant: 'PM2.5',
      measuredAt: '2026-12-22T13:30:00.000Z',
    });
    expect(s?.pm25).toBe(187.6);
    expect(s?.usAqi).toBe(263);
  });
  it('drops a station with no PM reading', () => {
    expect(by('Silk Board')).toBeUndefined();
  });
  it('treats NA as missing', () => {
    const s = by('IMD Lodhi');
    expect(s).toBeDefined();
    expect(s?.indiaAqi).toBe(247);
  });
  it('returns nothing for a bad payload', () => {
    expect(parseCpcbRecords(null)).toEqual([]);
    expect(parseCpcbRecords([{ station: 'x' }])).toEqual([]);
  });
});

it('prefers a station with PM2.5 over a nearer one without', () => {
  const now = Date.parse('2026-12-22T14:00:00Z');
  const base = {
    longitude: 77.59,
    measuredAt: '2026-12-22T13:30:00.000Z',
    indiaAqi: 101,
    dominant: 'CO',
    pm10: 100,
  };
  const near = {
    ...base,
    name: 'near',
    latitude: 12.98,
    usAqi: null,
    pm25: null,
  };
  const full = { ...base, name: 'full', latitude: 13.03, usAqi: 159, pm25: 70 };
  for (const list of [
    [near, full],
    [full, near],
  ])
    expect(nearestStation(list, 12.97, 77.59, 15, now)?.name).toBe('full');
  expect(nearestStation([near], 12.97, 77.59, 15, now)?.name).toBe('near');
});
