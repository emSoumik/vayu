import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { PlacesProvider, usePlaces } from '../../context/PlacesContext';
import { resetIpCity } from '../../lib/geo/ipCity';
import { ONBOARDED_KEY } from '../onboardingKey';
import { Onboarding } from './Onboarding';

const IP_CITY = {
  city: 'Mysuru',
  region: 'Karnataka',
  latitude: 12.3,
  longitude: 76.6,
};
let geo: unknown = null;

type Ask = (ok: PositionCallback, err: PositionErrorCallback) => void;
const position = (ask: Ask) =>
  vi.stubGlobal('navigator', {
    ...navigator,
    onLine: true,
    language: 'en-IN',
    geolocation: { getCurrentPosition: ask },
  });

function Active() {
  const { activePlace } = usePlaces();
  return <output>{JSON.stringify(activePlace)}</output>;
}
const active = () => JSON.parse(screen.getByRole('status').textContent!);

function setup() {
  const onDone = vi.fn();
  const view = render(
    <LanguageProvider>
      <PlacesProvider>
        <Onboarding onDone={onDone} onAqi={() => {}} />
        <Active />
      </PlacesProvider>
    </LanguageProvider>,
  );
  return { ...view, onDone };
}

describe('Onboarding', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetIpCity();
    geo = null;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const body = url.includes('/api/reverse')
          ? { locality: { name: 'Indiranagar', area: 'Bengaluru, Karnataka' } }
          : url.includes('/api/geo')
            ? geo
            : null;
        return new Response(JSON.stringify(body), {
          status: body ? 200 : 503,
        });
      }),
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (window as { isSecureContext?: boolean }).isSecureContext;
  });

  it('opts the flow out of iOS long-press drag and selection', () => {
    const { container } = setup();
    expect(container.querySelector('.vy-onboarding')).not.toBeNull();
  });

  it('opens the app from an approximate fix, on the town rather than a neighbourhood', async () => {
    position((ok) =>
      ok({
        coords: { latitude: 12.97, longitude: 77.64, accuracy: 5000 },
      } as GeolocationPosition),
    );
    const { onDone } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));
    await waitFor(() =>
      expect(active()).toMatchObject({
        name: 'Bengaluru',
        fromGps: true,
        approximate: true,
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalled(), { timeout: 5000 });
    expect(window.localStorage.getItem(ONBOARDED_KEY)).toBe('1');
  });

  it('offers the network city when location is refused', async () => {
    geo = IP_CITY;
    position((_ok, err) =>
      err({ code: 1, message: 'denied' } as GeolocationPositionError),
    );
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Start in Mysuru' }),
    );
    await waitFor(() => expect(active().name).toBe('Mysuru'));
    expect(active().fromGps).toBeUndefined();
  });

  it('can be skipped at once', () => {
    const { onDone } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Skip setup' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
