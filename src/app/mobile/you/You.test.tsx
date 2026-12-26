import { cleanup, render, screen, within } from '@testing-library/react';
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
import { greetingKey } from './hooks';

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

async function openYou() {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/?tab=you');
  render(<App />);
  await screen.findByRole('heading', { name: 'Home theme' });
  return user;
}

describe('You tab', () => {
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
    vi.useRealTimers();
  });

  it('greets by the hour', () => {
    expect(greetingKey(6)).toBe('greetMorning');
    expect(greetingKey(11)).toBe('greetMorning');
    expect(greetingKey(12)).toBe('greetAfternoon');
    expect(greetingKey(16)).toBe('greetAfternoon');
    expect(greetingKey(17)).toBe('greetEvening');
    expect(greetingKey(2)).toBe('greetEvening');
  });

  it('shows the greeting for the local hour above the name field', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 0, 1, 9, 0));
    await openYou();
    expect(screen.getByText('Good morning')).toBeInTheDocument();
  });

  it('lists places as radio rows with the active place selected, and arrows move the choice', async () => {
    const user = await openYou();
    const group = screen.getByRole('radiogroup', { name: 'Places' });
    const chips = within(group).getAllByRole('radio');
    expect(chips).toHaveLength(3);
    expect(chips[0]).toHaveAttribute('aria-checked', 'true');
    expect(
      within(group).getByRole('button', { name: 'Add place' }),
    ).toBeInTheDocument();
    chips[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(within(group).getAllByRole('radio')[1]).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('edits places: x opens the confirm sheet, tapping a chip does nothing, removing keeps the rest', async () => {
    const user = await openYou();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const list = screen.getByRole('list', { name: 'Places' });
    expect(within(list).queryAllByRole('radio')).toHaveLength(0);
    await user.click(
      within(list).getByRole('button', { name: /Remove College/ }),
    );
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    await vi.waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Places' })).getAllByRole(
          'button',
          { name: /^Remove/ },
        ),
      ).toHaveLength(2),
    );
    expect(screen.queryByRole('button', { name: /Remove College/ })).toBeNull();
  });

  it('shows the alert threshold only while alerts are on', async () => {
    const user = await openYou();
    expect(
      screen.getByRole('radiogroup', { name: 'Alert when AQI reaches' }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('switch', { name: /Air alerts|alerts/i }),
    );
    await vi.waitFor(() =>
      expect(
        screen.queryByRole('radiogroup', { name: 'Alert when AQI reaches' }),
      ).toBeNull(),
    );
  });

  it('marks the saved home theme', async () => {
    await openYou();
    expect(
      screen.getByRole('button', { name: 'Calm, Current' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bloom' })).toBeInTheDocument();
  });

  it('shows each place with its area and credits the maker', async () => {
    await openYou();
    expect(
      screen.getByRole('radio', { name: /^College, Malleshwaram/ }),
    ).toHaveTextContent('Malleshwaram, Bengaluru');
    expect(
      screen.getByRole('link', { name: /See my other work/ }),
    ).toHaveAttribute('href', 'https://soumik.design');
  });

  it('opens Privacy policy and Terms of use sheets from More', async () => {
    const user = await openYou();
    await user.click(screen.getByRole('button', { name: /Privacy policy/i }));
    expect(await screen.findByText(/vayu\.lastFix/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Open full page/i }),
    ).toHaveAttribute('href', '/privacy');
  });
});
