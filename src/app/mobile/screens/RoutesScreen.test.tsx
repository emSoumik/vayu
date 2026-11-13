import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutesState } from '../../hooks/useRoutes';
import { PlacesProvider } from '../../context/PlacesContext';
import { makeRoute } from '../lib/fixtures';
import { WATCH_HANDOFF_KEY } from '../lib/handoff';
import { RoutesScreen } from './RoutesScreen';

const { hookState, mapProps } = vi.hoisted(() => ({
  hookState: { current: { status: 'loading' } as RoutesState },
  mapProps: {
    current: undefined as
      | undefined
      | {
          onPick?: (lat: number, lng: number) => void;
          pickingMode?: boolean;
          routes: { id: string }[];
        },
  },
}));

vi.mock('../../hooks/useRoutes', () => ({
  useRoutes: vi.fn(() => hookState.current),
}));
vi.mock('../components/RouteMap', () => ({
  RouteMap: (props: {
    onPick?: (lat: number, lng: number) => void;
    pickingMode?: boolean;
    routes: { id: string }[];
  }) => {
    mapProps.current = props;
    return (
      <div data-testid="route-map" data-picking={String(!!props.pickingMode)} />
    );
  },
}));

import { useRoutes } from '../../hooks/useRoutes';

const available = (routes: ReturnType<typeof makeRoute>[]): RoutesState => ({
  status: 'available',
  routes,
  fetchedAt: '2026-11-13T06:00:00.000Z',
  attribution: 'openrouteservice',
});

const clean = makeRoute('clean', {
  name: 'Quiet streets',
  pm25: 22,
  durationMinutes: 38,
  distanceKm: 7.2,
  mix: 'mixed',
  confidence: 'high',
  flags: { cleanest: true, fastest: false, direct: false },
  visualRole: 'cleanest',
});
const quick = makeRoute('quick', {
  name: 'Outer Ring Road',
  pm25: 61,
  durationMinutes: 24,
  distanceKm: 6.1,
  flags: { cleanest: false, fastest: true, direct: true },
  visualRole: 'fastest',
});
const unrated = makeRoute('unrated', {
  name: 'Unknown coverage',
  pm25: null,
  durationMinutes: 22,
  distanceKm: 5.8,
  visualRole: 'unrated',
});

function renderScreen() {
  return render(
    <PlacesProvider>
      <RoutesScreen />
    </PlacesProvider>,
  );
}

const lastCall = () => vi.mocked(useRoutes).mock.calls.at(-1)!;

beforeEach(() => {
  window.scrollTo = vi.fn();
  window.localStorage.clear();
  vi.mocked(useRoutes).mockClear();
  mapProps.current = undefined;
  hookState.current = { status: 'loading' };
});

describe('RoutesScreen requests', () => {
  it('starts from the active place (Bengaluru) with real coordinates and the walk mode', () => {
    renderScreen();
    const [origin, destination, mode] = lastCall();
    expect(origin).toEqual({ latitude: 12.9784, longitude: 77.6408 });
    expect(destination.latitude).toBeGreaterThan(12.75);
    expect(destination.latitude).toBeLessThan(13.18);
    expect(mode).toBe('walk');
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.queryByText(/mumbai/i)).not.toBeInTheDocument();
  });

  it('re-requests with the chosen travel mode', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('radio', { name: /cycle/i }));
    expect(lastCall()[2]).toBe('cycle');
    await user.click(screen.getByRole('radio', { name: /drive/i }));
    expect(lastCall()[2]).toBe('drive');
  });

  it('lets the person pick a Bengaluru destination from the sheet', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('button', { name: /^To/ }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Choose destination',
    });
    expect(within(dialog).getByText('Koramangala')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('option', { name: /Lalbagh/ }));
    expect(lastCall()[1]).toEqual({ latitude: 12.9507, longitude: 77.5848 });
  });

  it('holds the request while the sheet is open', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('button', { name: /^From/ }));
    await screen.findByRole('dialog');
    expect(lastCall()[3]).toBe(false);
  });

  it('swaps start and destination', async () => {
    const user = userEvent.setup();
    renderScreen();
    const [, destination] = lastCall();
    await user.click(
      screen.getByRole('button', { name: 'Swap start and destination' }),
    );
    expect(lastCall()[0]).toEqual(destination);
    expect(lastCall()[1]).toEqual({ latitude: 12.9784, longitude: 77.6408 });
  });
});

describe('RoutesScreen map picking', () => {
  it('only accepts taps inside the Bengaluru bounds, with a friendly message otherwise', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('button', { name: /^To/ }));
    await user.click(
      await screen.findByRole('button', { name: 'Pick on map' }),
    );
    expect(screen.getByTestId('route-map')).toHaveAttribute(
      'data-picking',
      'true',
    );

    act(() => mapProps.current?.onPick?.(19.076, 72.8777));
    expect(screen.getByRole('alert')).toHaveTextContent(
      /outside the Bengaluru area/i,
    );
    expect(screen.getByTestId('route-map')).toHaveAttribute(
      'data-picking',
      'true',
    );

    act(() => mapProps.current?.onPick?.(12.9352, 77.6245));
    expect(
      screen.getByText(/^Pinned · 12\.935°N, 77\.62\d°E$/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('route-map')).toHaveAttribute(
      'data-picking',
      'false',
    );
    expect(lastCall()[1]).toEqual({ latitude: 12.9352, longitude: 77.6245 });
  });

  it('can cancel picking', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('button', { name: /^From/ }));
    await user.click(
      await screen.findByRole('button', { name: 'Pick on map' }),
    );
    await user.click(screen.getByRole('button', { name: /cancel start/i }));
    expect(screen.getByTestId('route-map')).toHaveAttribute(
      'data-picking',
      'false',
    );
  });
});

describe('RoutesScreen states', () => {
  it('shows skeleton rows (no route options) while loading', () => {
    const { container } = renderScreen();
    expect(container.querySelectorAll('.vr-skel').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-route-row]')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /send to watch/i }),
    ).not.toBeInTheDocument();
  });

  it('lists ranked routes with duration, distance, PM2.5, evidence, badges and detour', () => {
    hookState.current = available([unrated, quick, clean]);
    const { container } = renderScreen();
    const rows = [...container.querySelectorAll('[data-route-row]')].map((el) =>
      el.getAttribute('data-route-row'),
    );
    expect(rows).toEqual(['clean', 'quick', 'unrated']);

    const cleanRow = container.querySelector(
      '[data-route-row="clean"]',
    ) as HTMLElement;
    expect(within(cleanRow).getByText('Quiet streets')).toBeInTheDocument();
    expect(within(cleanRow).getByText('Lowest PM2.5')).toBeInTheDocument();
    expect(cleanRow).toHaveTextContent('Mean PM2.5 22 µg/m³');
    expect(cleanRow).toHaveTextContent('7.2 km');
    expect(cleanRow).toHaveTextContent('38');
    expect(cleanRow).toHaveTextContent('+16 min vs fastest');
    expect(cleanRow).toHaveAttribute('aria-checked', 'true');
    expect(cleanRow).toHaveTextContent('Observed + modelled · High confidence');

    const quickRow = container.querySelector(
      '[data-route-row="quick"]',
    ) as HTMLElement;
    expect(
      within(quickRow).getByText('Fastest', { selector: 'span' }),
    ).toBeInTheDocument();
    expect(within(quickRow).getByText('Direct')).toBeInTheDocument();
    expect(quickRow).toHaveAttribute('aria-checked', 'false');
  });

  it('keeps unrated routes honest: unrated chip, no clean or lowest badge, never selected by default', async () => {
    hookState.current = available([
      makeRoute('u', {
        name: 'Unknown coverage',
        pm25: null,
        durationMinutes: 20,
        flags: { cleanest: true, fastest: true, direct: false },
        visualRole: 'unrated',
      }),
      quick,
    ]);
    const { container } = renderScreen();
    const row = container.querySelector('[data-route-row="u"]') as HTMLElement;
    expect(within(row).getByText('Unrated')).toBeInTheDocument();
    expect(row).toHaveTextContent('Air rating unavailable');
    expect(row).not.toHaveTextContent(/lowest pm2\.5/i);
    expect(container.querySelector('[data-route-row="quick"]')).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await userEvent.setup().click(row);
    expect(row).toHaveTextContent(/not ranked and is never called clean/i);
  });

  it('explains a 503 as routing not configured and points at the README', () => {
    hookState.current = {
      status: 'error',
      routes: [],
      fetchedAt: '2026-11-13T06:00:00.000Z',
      message: 'Route request failed (503).',
    };
    renderScreen();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Routing is not set up on this server');
    expect(alert).toHaveTextContent('OPENROUTESERVICE_API_KEY');
    expect(alert).toHaveTextContent(/README/);
    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument();
  });

  it('retries by pausing and resuming the request', async () => {
    hookState.current = {
      status: 'error',
      routes: [],
      fetchedAt: '2026-11-13T06:00:00.000Z',
      message: 'Routes could not be loaded.',
    };
    renderScreen();
    vi.mocked(useRoutes).mockClear();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: /try again/i }));
    const enabledSequence = vi.mocked(useRoutes).mock.calls.map((c) => c[3]);
    expect(enabledSequence).toContain(false);
    expect(enabledSequence.at(-1)).toBe(true);
  });

  it('does not offer retry for identical start and destination', () => {
    hookState.current = {
      status: 'error',
      routes: [],
      fetchedAt: '2026-11-13T06:00:00.000Z',
      message: 'Start and destination are the same place.',
    };
    renderScreen();
    expect(screen.getByRole('status')).toHaveTextContent(
      /pick two different places/i,
    );
    expect(
      screen.queryByRole('button', { name: /try again/i }),
    ).not.toBeInTheDocument();
  });

  it('shows an empty state if the service returns no routes', () => {
    hookState.current = available([]);
    renderScreen();
    expect(screen.getByRole('status')).toHaveTextContent(
      /no road route found/i,
    );
  });

  it('says it is offline instead of a generic failure', () => {
    const online = vi
      .spyOn(window.navigator, 'onLine', 'get')
      .mockReturnValue(false);
    hookState.current = {
      status: 'error',
      routes: [],
      fetchedAt: '2026-11-13T06:00:00.000Z',
      message: 'Routes could not be loaded.',
    };
    renderScreen();
    expect(screen.getByRole('alert')).toHaveTextContent('You are offline');
    expect(screen.getByText('Offline')).toBeInTheDocument();
    online.mockRestore();
  });
});

describe('RoutesScreen send to watch', () => {
  it('stores the selected route summary, announces it and notifies the watch', async () => {
    hookState.current = available([clean, quick]);
    const listener = vi.fn();
    window.addEventListener('vayu:watch-handoff', listener);
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('radio', { name: /outer ring road/i }));
    await user.click(
      screen.getByRole('button', { name: /send to watch · 24 min/i }),
    );
    window.removeEventListener('vayu:watch-handoff', listener);

    const stored = JSON.parse(
      window.localStorage.getItem(WATCH_HANDOFF_KEY) ?? 'null',
    );
    expect(stored).toMatchObject({
      routeId: 'quick',
      name: 'Outer Ring Road',
      durationMinutes: 24,
      distanceKm: 6.1,
      pm25: 61,
      sourceMix: 'modelled',
      origin: { name: 'Home' },
    });
    expect(listener).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('button', { name: 'Sent to Watch' }),
    ).toBeInTheDocument();
  });

  it('clears the confirmation when the selected route changes', async () => {
    hookState.current = available([clean, quick]);
    const user = userEvent.setup();
    renderScreen();
    await user.click(screen.getByRole('button', { name: /send to watch/i }));
    expect(
      screen.getByRole('button', { name: 'Sent to Watch' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /outer ring road/i }));
    expect(
      screen.getByRole('button', { name: /send to watch · 24 min/i }),
    ).toBeInTheDocument();
  });
});
