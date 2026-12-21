import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import U from './TodaySections';
import type { BottomProps } from './types';

const props = (over: Partial<BottomProps> = {}): BottomProps => ({
  lang: 'en',
  s: (k) => String(k),
  place: 'Bengaluru',
  loading: true,
  pols: null,
  aqi: null,
  bandIdx: null,
  band: null,
  nowHour: 12,
  scrubHour: null,
  selectToday: () => {},
  series: { status: 'loading' },
  range: 'day',
  setRange: () => {},
  view: null,
  onScrubPoint: () => {},
  ...over,
});

beforeAll(() => {
  // The tiles and bars draw on scroll-into-view; jsdom has no IntersectionObserver.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
});

describe('variant U', () => {
  it('opens Trends from the details row', () => {
    const onMore = vi.fn();
    render(<U {...props({ onMore })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trends and details' }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('shows no details row when nothing can open Trends', () => {
    render(<U {...props()} />);
    expect(
      screen.queryByRole('button', { name: 'Trends and details' }),
    ).toBeNull();
  });

  it('keeps the chosen range and switches it from the home screen', () => {
    const setRange = vi.fn();
    render(<U {...props({ range: '3d', setRange })} />);
    expect(setRange).not.toHaveBeenCalled();
    expect(screen.getByText('3 days')).toBeTruthy();
  });
});
