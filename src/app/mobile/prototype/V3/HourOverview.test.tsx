import { cleanup, render } from '@testing-library/react';
import { motionValue } from 'motion/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HourOverview } from './HourOverview';

const labels = Array.from({ length: 24 }, (_, h) => (h === 14 ? 'Now' : `${((h + 11) % 12) + 1} ${h < 12 ? 'am' : 'pm'}`));

const wheel = (over: Partial<Parameters<typeof HourOverview>[0]> = {}) =>
  render(<HourOverview pos={motionValue(12)} veil={motionValue(1)} width={430} center={12} labels={labels} lang="en" {...over} />);

describe('HourOverview', () => {
  afterEach(cleanup);

  it('is decoration for the sky: hidden from the reader, in the sky\'s own text colour (never a fixed white or black)', () => {
    const { container } = wheel();
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.style.color).toContain('var(--arc-text');
    expect(root.style.pointerEvents).toBe('none');
  });

  it('writes each hour the way its label splits: the number big, the am or pm apart, a word whole', () => {
    const { getAllByText, getByText } = wheel({ center: 12 });
    expect(getAllByText('8').length).toBeGreaterThan(0);
    expect(getAllByText('am').length).toBeGreaterThan(0);
    expect(getByText('Now')).toBeTruthy();
  });

  it('draws only the hours that can be on screen around the centre, not all 24', () => {
    const { getAllByText } = wheel({ center: 12 });
    const numerals = getAllByText(/^(\d+|Now)$/);
    expect(numerals.length).toBeGreaterThanOrEqual(15);
    expect(numerals.length).toBeLessThan(24);
  });

  it('stops at the ends of the day: nothing before midnight', () => {
    const { getAllByText, queryByText } = wheel({ center: 0, pos: motionValue(0) });
    expect(getAllByText(/^(\d+|Now)$/).length).toBeLessThan(12);
    expect(queryByText('-1')).toBeNull();
  });
});
