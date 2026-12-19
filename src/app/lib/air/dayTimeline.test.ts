import { describe, expect, it } from 'vitest';
import { buildDayTimeline } from './dayTimeline';

const pt = (h: number, aqi: number | null) => ({
  time: `2026-11-18T${String(h).padStart(2, '0')}:00`,
  usAqi: aqi,
  pm25: aqi == null ? null : aqi / 2,
});
const at = (h: number) => new Date(2026, 10, 18, h, 30);

describe('buildDayTimeline', () => {
  it('has 24 slots with past/now/future and null for missing hours', () => {
    const t = buildDayTimeline([pt(8, 90), pt(9, 100)], at(9));
    expect(t.slots).toHaveLength(24);
    expect(t.slots[8].state).toBe('past');
    expect(t.slots[9].state).toBe('now');
    expect(t.slots[10].state).toBe('future');
    expect(t.slots[3].aqi).toBeNull();
    expect(t.nowAqi).toBe(100);
    expect(t.summaryKey).toBe('unknown');
  });
  it('finds peak, low and cleanest remaining 2h window', () => {
    const t = buildDayTimeline(
      [pt(8, 150), pt(9, 100), pt(10, 80), pt(11, 60), pt(12, 70), pt(14, 40)],
      at(9),
    );
    expect(t.peak).toEqual({ hour: 8, aqi: 150 });
    expect(t.low).toEqual({ hour: 14, aqi: 40 });
    expect(t.bestWindow).toEqual({ startHour: 11, endHour: 13, meanAqi: 65 });
  });
  it('returns null window with fewer than 2 consecutive points', () => {
    expect(buildDayTimeline([pt(9, 50)], at(9)).bestWindow).toBeNull();
    expect(buildDayTimeline([], at(9)).peak).toBeNull();
  });
  it('finds the current hour in the place zone, not the device zone', () => {
    // 2026-11-18 03:30 UTC is 09:00 in Kolkata and 19:30 the evening before in Los Angeles.
    const instant = new Date('2026-11-18T03:30:00Z');
    const pts = [pt(8, 90), pt(9, 100), pt(10, 80)];
    const kolkata = buildDayTimeline(pts, instant, 'Asia/Kolkata');
    expect(kolkata.slots[9].state).toBe('now');
    expect(kolkata.nowAqi).toBe(100);
    const la = buildDayTimeline(pts, instant, 'America/Los_Angeles');
    expect(la.slots[19].state).toBe('now');
    expect(la.slots[9].state).toBe('past');
    expect(la.nowAqi).toBeNull();
  });
  it('detects trend', () => {
    const rising = [0, 1, 2, 3, 4, 5].map((h) => pt(h, h < 3 ? 50 : 90));
    expect(buildDayTimeline(rising, at(5)).summaryKey).toBe('worsening');
    const falling = [0, 1, 2, 3, 4, 5].map((h) => pt(h, h < 3 ? 90 : 50));
    expect(buildDayTimeline(falling, at(5)).summaryKey).toBe('improving');
    const flat = [0, 1, 2, 3, 4, 5].map((h) => pt(h, 70));
    expect(buildDayTimeline(flat, at(5)).summaryKey).toBe('steady');
  });
});
