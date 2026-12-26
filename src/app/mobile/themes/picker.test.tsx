import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../hooks/useAirQuality', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../hooks/useAirQuality')>();
  const { getSampleAirReading } =
    await import('../../components/now/airReading');
  const state = {
    result: null,
    reading: getSampleAirReading('fresh'),
    loading: false,
    online: true,
    refresh: () => undefined,
  };
  return { ...actual, useAirQuality: () => state };
});
vi.mock('../../hooks/useAirHistory', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../hooks/useAirHistory')>();
  return { ...actual, useAirHistory: () => ({ status: 'loading' }) };
});
vi.mock('../routes/Routes', () => ({
  RoutesTab: () => <h1>Routes screen</h1>,
}));

import App from '../../App';
import { ONBOARDED_KEY } from '../onboardingKey';
import { getThemePreview, setThemePreview } from './store';

const savedTheme = () =>
  (
    JSON.parse(window.localStorage.getItem('vayu.prefs') ?? '{}') as {
      homeTheme?: string;
    }
  ).homeTheme ?? 'calm';
const row = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}`) });
const dockTab = () =>
  screen
    .getAllByRole('tab', { hidden: true })
    .find((t) => t.getAttribute('aria-selected') === 'true');
const bar = () => screen.findByRole('group', { name: 'Home theme preview' });
// Today's skeletons are role=status too, so the toast's live region is found by its own marker.
const status = () =>
  document.querySelector<HTMLElement>('[data-toast-region]') as HTMLElement;

async function openYou() {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/?tab=you');
  render(<App />);
  await screen.findByRole('heading', { name: 'Home theme' });
  return user;
}

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

describe('You > Home theme picker', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('offline'))),
    );
    window.localStorage.clear();
    window.localStorage.setItem(ONBOARDED_KEY, '1');
    window.localStorage.setItem(
      'vayu.prefs',
      JSON.stringify({ homeTheme: 'calm' }),
    );
  });
  afterEach(() => {
    cleanup();
    setThemePreview(null);
  });

  it('lists Horizon, Calm and Bloom as portraits and marks the one in use', async () => {
    await openYou();
    expect(row('Calm')).toHaveAccessibleName('Calm, Current');
    expect(row('Bloom')).toHaveAccessibleName('Bloom');
    expect(row('Horizon')).toHaveAccessibleName('Horizon');
    expect(row('Bloom')).not.toHaveAccessibleName(/Current/);
  });

  it('opens a live preview on Today without saving anything; Cancel returns to You with the theme untouched', async () => {
    const user = await openYou();
    await user.click(row('Bloom'));

    const preview = await bar();
    expect(getThemePreview()).toBe('bloom');
    expect(dockTab()).toHaveAttribute('aria-label', 'Today');
    expect(within(preview).getByRole('radio', { name: 'Bloom' })).toBeChecked();
    expect(savedTheme()).toBe('calm');

    // The three themes can be tried one after another.
    await user.click(within(preview).getByRole('radio', { name: 'Horizon' }));
    expect(getThemePreview()).toBe('horizon');
    expect(
      within(preview).getByText(/The sky at the horizon/),
    ).toBeInTheDocument();

    await user.click(within(preview).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Home theme preview' }),
      ).not.toBeInTheDocument(),
    );
    expect(getThemePreview()).toBeNull();
    expect(dockTab()).toHaveAttribute('aria-label', 'You');
    expect(savedTheme()).toBe('calm');
    expect(row('Calm')).toHaveAccessibleName(/Current/);
  });

  it('Escape cancels the preview too, and focus goes back to the card that opened it', async () => {
    const user = await openYou();
    await user.click(row('Horizon'));
    const preview = await bar();
    // Focus moves into the bar when the preview opens.
    await waitFor(() =>
      expect(preview.contains(document.activeElement)).toBe(true),
    );
    await user.keyboard('{Escape}');
    await waitFor(() => expect(getThemePreview()).toBeNull());
    expect(dockTab()).toHaveAttribute('aria-label', 'You');
    expect(savedTheme()).toBe('calm');
    await waitFor(() => expect(row('Horizon')).toHaveFocus());
  });

  it('Choose saves the theme, lands on Today (not back in settings) and raises a toast; Undo puts the old theme back and stays on Today', async () => {
    const user = await openYou();
    await user.click(row('Bloom'));
    await user.click(
      within(await bar()).getByRole('button', { name: 'Choose' }),
    );

    await waitFor(() =>
      expect(
        within(status()).getByText('Bloom theme selected'),
      ).toBeInTheDocument(),
    );
    expect(savedTheme()).toBe('bloom');
    expect(getThemePreview()).toBeNull();
    expect(dockTab()).toHaveAttribute('aria-label', 'Today');
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Home theme preview' }),
      ).not.toBeInTheDocument(),
    );

    // The bar the focus was on is gone: focus lands on the current tab in the dock.
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Today' })).toHaveFocus(),
    );

    await user.click(within(status()).getByRole('button', { name: 'Undo' }));
    expect(savedTheme()).toBe('calm');
    expect(dockTab()).toHaveAttribute('aria-label', 'Today');
    await waitFor(() =>
      expect(
        within(status()).queryByText('Bloom theme selected'),
      ).not.toBeInTheDocument(),
    );
  });

  it('Undo goes back to the theme saved when the picker opened, not to the last one previewed', async () => {
    window.localStorage.setItem(
      'vayu.prefs',
      JSON.stringify({ homeTheme: 'horizon' }),
    );
    const user = await openYou();
    await user.click(row('Calm'));
    const preview = await bar();
    await user.click(within(preview).getByRole('radio', { name: 'Bloom' }));
    await user.click(within(preview).getByRole('radio', { name: 'Calm' }));
    await user.click(within(preview).getByRole('button', { name: 'Choose' }));
    await waitFor(() =>
      expect(
        within(status()).getByText('Calm theme selected'),
      ).toBeInTheDocument(),
    );
    expect(savedTheme()).toBe('calm');

    await user.click(within(status()).getByRole('button', { name: 'Undo' }));
    expect(savedTheme()).toBe('horizon');
  });

  it('a later choice replaces the toast on screen, and the choice survives a reload', async () => {
    const user = await openYou();
    await user.click(row('Bloom'));
    await user.click(
      within(await bar()).getByRole('button', { name: 'Choose' }),
    );
    await waitFor(() =>
      expect(
        within(status()).getByText('Bloom theme selected'),
      ).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('tab', { name: 'You' }));
    await user.click(await screen.findByRole('button', { name: /^Horizon/ }));
    await user.click(
      within(await bar()).getByRole('button', { name: 'Choose' }),
    );
    await waitFor(() =>
      expect(
        within(status()).getByText('Horizon theme selected'),
      ).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        within(status()).queryByText('Bloom theme selected'),
      ).not.toBeInTheDocument(),
    );
    expect(savedTheme()).toBe('horizon');

    cleanup();
    await openYou();
    expect(row('Horizon')).toHaveAccessibleName('Horizon, Current');
  });
});
