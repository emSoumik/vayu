import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
    { ...base, from: 16, to: 24, level: 'avoid', peak: 180, cause: 'pm' },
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

describe('PlanSheet', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
  });

  it('opens on now, answers for another hour, and comes back', () => {
    show();
    const hours = screen.getByRole('slider');
    expect(hours.getAttribute('aria-valuetext')).toMatch(/^Now, AQI 120\./);
    expect(screen.getByText('Optional')).toBeTruthy();
    fireEvent.keyDown(hours, { key: 'End' });
    expect(hours.getAttribute('aria-valuetext')).toMatch(/AQI 180\./);
    expect(hours.getAttribute('aria-valuetext')).toMatch(/Wear one outside/);
    fireEvent.click(screen.getByRole('button', { name: 'Back to now' }));
    expect(hours.getAttribute('aria-valuetext')).toMatch(/^Now/);
  });

  it('opens on the hour of the line that was tapped', () => {
    show({ startHour: 16 });
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('10');
  });

  it('keeps the choice of who it is for', () => {
    show();
    fireEvent.click(screen.getByRole('radio', { name: 'Sensitive' }));
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toMatch(
      /N95 mask: Wear one/,
    );
    cleanup();
    show();
    expect(
      screen
        .getByRole('radio', { name: 'Sensitive' })
        .getAttribute('aria-checked'),
    ).toBe('true');
  });

  it('gives limits, not times, when the station and the forecast disagree', () => {
    show({ quiet: true, aqi: 260, startHour: 16 });
    expect(screen.getByText('Better to stay in')).toBeTruthy();
    const scale = screen.getByRole('slider');
    expect(scale.getAttribute('aria-valuetext')).toBe(
      'Now, AQI 260. Walk: Skip above 150. Run: Skip above 100. Windows: Shut above 100. N95 mask: Wear above 150',
    );
    expect(document.body.textContent).not.toMatch(/\d\s?[ap]m/i);
    fireEvent.keyDown(scale, { key: 'Home' });
    expect(scale.getAttribute('aria-valuetext')).toMatch(
      /AQI 10\. Walk: Good up to 100/,
    );
  });
});
