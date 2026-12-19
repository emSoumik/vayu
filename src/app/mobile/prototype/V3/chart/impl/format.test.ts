import { describe, expect, it } from 'vitest';
import { rangeText } from './format';

const IST = 'Asia/Kolkata';
/** 22:00 IST on 29 Nov 2026 is 16:30 UTC. */
const at = (h: number) => Date.UTC(2026, 10, 29, h - 6, 30);

describe('rangeText', () => {
  it('shares am/pm inside one day', () => {
    expect(rangeText(at(19), at(21), IST, 'en')).toMatch(/^7–9[\s\u00A0]pm$/);
  });

  it('never prints dates for a window over midnight', () => {
    const text = rangeText(at(22), at(24), IST, 'en');
    expect(text).toBe('10\u00A0pm–12\u00A0am');
    expect(text).not.toMatch(/\d\/\d/);
  });

  it('uses a 24-hour clock for Hindi and Kannada', () => {
    expect(rangeText(at(19), at(21), IST, 'hi')).toBe('19:00–21:00');
    expect(rangeText(at(22), at(24), IST, 'kn')).toBe('22:00–00:00');
  });
});
