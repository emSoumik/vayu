import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSampleAirReading } from './components/now/airReading';

vi.mock('./hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./hooks')>();
  return {
    ...actual,
    useAirQuality: () => ({
      result: null,
      reading: getSampleAirReading('fresh'),
      loading: false,
      online: true,
      refresh: () => undefined,
    }),
    useAirHistory: () => ({ status: 'loading' }),
    useAirMonitors: () => ({ status: 'loading' }),
  };
});

vi.mock('./mobile/screens/RoutesScreen', () => ({
  RoutesScreen: () => <h1>Routes screen</h1>,
}));

import App from './App';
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

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('renders Summary first with the three dock tabs', async () => {
    render(<App />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Summary' }),
    ).toBeInTheDocument();
    const tabs = within(
      screen.getByRole('tablist', { name: 'Vāyu' }),
    ).getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('id'))).toEqual([
      'vy-tab-summary',
      'vy-tab-routes',
      'vy-tab-trends',
    ]);
    expect(screen.getByRole('tab', { name: /^Summary/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('navigates to Trends and Routes, and keeps the URL in sync', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: 'Summary' });

    await user.click(screen.getByRole('tab', { name: /^Trends/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Trends' }),
    ).toBeInTheDocument();
    expect(window.location.search).toBe('?tab=trends');

    await user.click(screen.getByRole('tab', { name: /^Routes/ }));
    expect(await screen.findByText('Routes screen')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Routes/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(document.title).toBe('Routes · Vāyu');
  });

  it('honours ?tab= on load', async () => {
    window.history.replaceState(null, '', '/?tab=trends');
    render(<App />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Trends' }),
    ).toBeInTheDocument();
  });

  it('opens the profile sheet, traps Escape, and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<App />);
    const opener = await screen.findByRole('button', { name: 'Open profile' });
    await user.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Profile' });
    expect(
      within(dialog).getByRole('button', { name: 'Done' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Where the numbers come from'),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('shows the watch companion at #/watch with a way back', async () => {
    window.history.replaceState(null, '', '/#/watch');
    render(<App />);
    expect(
      await screen.findByRole('link', { name: /phone app/i }),
    ).toHaveAttribute('href', '#/');
    await act(async () => {
      window.location.hash = '#/';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Summary' }),
    ).toBeInTheDocument();
  });
});

describe('view and tab parsing', () => {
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
