import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DayPlan } from './plan';
import { PlanSheet } from './PlanSheet';

const base = { lightest: false, eases: false };
const plan: DayPlan = {
  phase: 'day',
  hours: Array.from({ length: 18 }, (_, i) => ({
    t: i,
    hour: i + 6,
    aqi: i < 10 ? 120 : 180,
    cause: 'pm',
  })),
  tomorrow: false,
  stretches: [
    { ...base, from: 6, to: 16, level: 'caution', peak: 120, cause: 'pm' },
    { ...base, from: 16, to: 24, level: 'avoid', peak: 180, cause: 'ozone' },
  ],
  current: 0,
  next: { kind: 'steady' },
  recap: null,
  outlook: null,
  change: null,
};
const show = (over: Partial<Parameters<typeof PlanSheet>[0]> = {}) =>
  render(
    <PlanSheet
      open
      onClose={vi.fn()}
      plan={plan}
      quiet={false}
      aqi={120}
      nowHour={14}
      startHour={null}
      airOut={null}
      {...over}
    />,
  );
const zone = (name: RegExp) => screen.getByRole('button', { name });
const isOpen = (name: RegExp) => zone(name).getAttribute('aria-expanded');

describe('PlanSheet', () => {
  afterEach(cleanup);

  it('opens on the zone the air is in, and on another when tapped', () => {
    show();
    expect(isOpen(/^Easy walks, until 4.*Now, AQI 120/i)).toBe('true');
    expect(isOpen(/^Walks and runs, not today/)).toBe('false');
    fireEvent.click(zone(/^Stay in, from 4/));
    expect(isOpen(/^Stay in/)).toBe('true');
    expect(isOpen(/^Easy walks/)).toBe('false');
  });

  it('opens on the line that was tapped, and never sells a mask against ozone', () => {
    show({ startHour: 16 });
    expect(isOpen(/^Stay in/)).toBe('true');
    expect(zone(/^Stay in/).textContent).toMatch(/mask won’t stop ozone/);
    expect(zone(/^Stay in/).textContent).not.toMatch(/N95/);
  });

  it('advises most people and sensitive people together', () => {
    show();
    const text = zone(/^Easy walks/).textContent;
    expect(text).toMatch(/Most people/);
    expect(text).toMatch(/Sensitive people/);
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('says how far, not when, if the station and the forecast disagree', () => {
    show({ quiet: true, aqi: 260, startHour: 16 });
    expect(screen.getByText('110 points above an easy walk')).toBeTruthy();
    expect(isOpen(/^Stay in, above 150/)).toBe('true');
    expect(document.body.textContent).not.toMatch(/\d\s?[ap]m\b/i);
  });
});
