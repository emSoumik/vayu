import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The app reads these hooks from their own modules (and through the ./hooks barrel, which re-exports them), so mocking the leaves covers both.
vi.mock('./hooks/useAirQuality', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./hooks/useAirQuality')>();
  const { getSampleAirReading } = await import('./components/now/airReading');
  const state = {
    result: null,
    reading: getSampleAirReading('fresh'),
    loading: false,
    online: true,
    refresh: () => undefined,
  };
  return { ...actual, useAirQuality: () => state };
});
vi.mock('./hooks/useAirHistory', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./hooks/useAirHistory')>();
  return { ...actual, useAirHistory: () => ({ status: 'loading' }) };
});
vi.mock('./mobile/prototype/V3/Routes', () => ({
  RoutesTab: () => <h1>Routes screen</h1>,
}));

import App from './App';
import { ONBOARDED_KEY } from './mobile/prototype/V3/onboardingKey';
import { parseView } from './route';
import { tabFromQuery } from './mobile/tabs';

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const tabs = () => within(screen.getByRole('tablist')).getAllByRole('tab');
const selected = () =>
  tabs().find((t) => t.getAttribute('aria-selected') === 'true');

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new TypeError('offline'))),
  );
  window.localStorage.clear();
  window.localStorage.setItem(ONBOARDED_KEY, '1');
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('renders the shell: Today first, four dock tabs', async () => {
    render(<App />);
    expect(
      await screen.findByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument();
    expect(tabs().map((t) => t.getAttribute('aria-label'))).toEqual([
      'Today',
      'Routes',
      'Trends',
      'You',
    ]);
    expect(selected()).toHaveAttribute('aria-label', 'Today');
  });

  it('navigates between tabs and keeps ?tab= in sync', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('tablist');

    await user.click(screen.getByRole('tab', { name: 'Trends' }));
    expect(selected()).toHaveAttribute('aria-label', 'Trends');
    expect(window.location.search).toBe('?tab=trends');

    await user.click(screen.getByRole('tab', { name: 'Routes' }));
    expect(await screen.findByText('Routes screen')).toBeInTheDocument();
    expect(selected()).toHaveAttribute('aria-label', 'Routes');
    expect(window.location.search).toBe('?tab=routes');

    await user.click(screen.getByRole('tab', { name: 'You' }));
    expect(
      await screen.findByRole('heading', { name: 'You' }),
    ).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=you');
  });

  it('honours ?tab= on load', async () => {
    window.history.replaceState(null, '', '/?tab=trends');
    render(<App />);
    await screen.findByRole('tablist');
    expect(selected()).toHaveAttribute('aria-label', 'Trends');
  });

  it('parseView', () => {
    expect(parseView('#/watch')).toBe('watch');
    expect(parseView('#/watch/')).toBe('watch');
    expect(parseView('', '?view=watch')).toBe('watch');
    expect(parseView('#/', '')).toBe('phone');
    expect(parseView('#/other')).toBe('phone');
  });

  it('tabFromQuery accepts current and legacy names', () => {
    expect(tabFromQuery('?tab=routes')).toBe('routes');
    expect(tabFromQuery('?tab=navigate')).toBe('routes');
    expect(tabFromQuery('?tab=plan')).toBe('routes');
    expect(tabFromQuery('?tab=trends')).toBe('trends');
    expect(tabFromQuery('?tab=now')).toBe('summary');
    expect(tabFromQuery('')).toBe('summary');
  });
});
