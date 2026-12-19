import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { AirReading } from '../../components/now/airReading';
import type { AirDaySummary, AirHistoryPoint } from '../../lib/air';
import { useAirHistory, useAirQuality } from '../../hooks';
import { SummaryScreen } from './SummaryScreen';

vi.mock('../../hooks', () => ({
  useAirQuality: vi.fn(),
  useAirHistory: vi.fn(),
}));

vi.mock('../../context/PlacesContext', () => ({
  usePlaces: () => ({
    activePlace: {
      id: 'home',
      name: 'Home',
      area: 'Indiranagar, Bengaluru',
      kind: 'home',
      latitude: 12.9784,
      longitude: 77.6408,
    },
  }),
}));

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => true,
}));

const airQuality = vi.mocked(useAirQuality);
const airHistory = vi.mocked(useAirHistory);

const reading = (patch: Partial<AirReading> = {}): AirReading => ({
  state: 'fresh',
  aqi: 42,
  category: 'Good',
  observedAt: '2026-11-13T09:00:00.000Z',
  source: 'Open-Meteo modelled air data',
  confidence: 'Medium',
  location: 'Home model point',
  updatedLabel: 'Updated 5 min ago',
  trend: [],
  pollutants: [
    {
      id: 'pm25',
      label: 'PM2.5',
      value: 18,
      unit: 'µg/m³',
      guide: 60,
      note: '',
    },
    {
      id: 'pm10',
      label: 'PM10',
      value: 42,
      unit: 'µg/m³',
      guide: 100,
      note: '',
    },
    { id: 'no2', label: 'NO₂', value: 31, unit: 'µg/m³', guide: 80, note: '' },
    { id: 'o3', label: 'O₃', value: 58, unit: 'µg/m³', guide: 100, note: '' },
  ],
  ...patch,
});

const hourly = (hour: number, usAqi: number): AirHistoryPoint => ({
  time: `2026-11-13T${String(hour).padStart(2, '0')}:00`,
  usAqi,
  pm25: 20 + hour,
});

const day = (
  date: string,
  meanAqi: number,
  maxAqi: number,
  peakHour = 13,
): AirDaySummary => ({
  date,
  meanAqi,
  maxAqi,
  peakHour,
  sampleCount: 24,
});

const availableHistory = () =>
  ({
    status: 'available' as const,
    history: {
      location: { latitude: 12.97, longitude: 77.64 },
      fetchedAt: '2026-11-13T09:00:00.000Z',
      source: 'live' as const,
      hourly: [],
      today: [
        hourly(6, 40),
        hourly(9, 55),
        hourly(12, 91),
        hourly(15, 70),
        hourly(18, 52),
      ],
      days: [
        day('2026-11-07', 80, 120),
        day('2026-11-08', 30, 52),
        day('2026-11-09', 60, 90),
        day('2026-11-10', 70, 95),
        day('2026-11-11', 55, 80),
        day('2026-11-12', 66, 99),
        day('2026-11-13', 64, 91, 12),
      ],
    },
  }) satisfies ReturnType<typeof useAirHistory>;

function mockAir(
  r: AirReading | null,
  extra: Partial<ReturnType<typeof useAirQuality>> = {},
) {
  airQuality.mockReturnValue({
    result: null,
    reading: r,
    loading: r === null,
    online: true,
    refresh: vi.fn(),
    ...extra,
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 13, 20, 0));
  class ImmediateObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(target: Element) {
      this.cb(
        [
          {
            isIntersecting: true,
            intersectionRatio: 1,
            target,
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
      );
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal('IntersectionObserver', ImmediateObserver);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const chips = (container: HTMLElement, kind: string) =>
  container.querySelectorAll(`[data-chip="${kind}"]`);

describe('SummaryScreen', () => {
  it('shows skeletons while air quality and history load', () => {
    mockAir(null);
    airHistory.mockReturnValue({ status: 'loading' });
    render(<SummaryScreen onTrends={() => undefined} />);
    expect(
      screen.getByRole('status', { name: 'Loading air quality' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Loading highlights' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Modelled')).not.toBeInTheDocument();
    // Samples stay labelled even while loading.
    expect(screen.getAllByText('Sample')).toHaveLength(2);
  });

  it('renders real, modelled data with derived and sample labels', () => {
    mockAir(reading());
    airHistory.mockReturnValue(availableHistory());
    const { container } = render(<SummaryScreen onTrends={() => undefined} />);

    expect(screen.getByText('Indiranagar')).toBeInTheDocument();
    expect(screen.queryByText('Bandra')).not.toBeInTheDocument();
    expect(screen.getByText('Updated 5 min ago')).toBeInTheDocument();
    expect(screen.getByText('Good')).toBeInTheDocument();

    // Air comfort is derived from AQI 42: 100 - 0.4 * 42 = 83.
    const comfort = screen.getByRole('button', {
      name: /Air quality in Indiranagar: AQI 42/,
    });
    expect(comfort).toBeInTheDocument();
    expect(
      screen.getByLabelText('Air comfort 83 of 100, derived from AQI 42'),
    ).toBeInTheDocument();

    expect(
      screen.getByText('AQI peaked at 91 around 12 PM.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sunday had the cleanest air.'),
    ).toBeInTheDocument();

    // Pollutants row with guide values.
    expect(screen.getAllByText('guide 60').length).toBeGreaterThan(0);
    expect(screen.getAllByText('guide 100')).toHaveLength(2);
    expect(screen.getByText('guide 80')).toBeInTheDocument();

    expect(chips(container, 'modelled').length).toBeGreaterThan(0);
    expect(chips(container, 'derived')).toHaveLength(2); // comfort hero + air score
    expect(chips(container, 'sample')).toHaveLength(2);
    expect(chips(container, 'demo')).toHaveLength(0);
    expect(chips(container, 'offline')).toHaveLength(0);

    // Air Score = 100 - mean(daily means)/2 = 100 - 60.7/2 = 70 (mean of 80,30,60,70,55,66,64 = 60.71).
    expect(screen.getByLabelText(/Air score 70 of 100/)).toBeInTheDocument();
    // The sample tiles never claim a measurement.
    expect(
      screen.getByLabelText(/Breath rate, sample value/),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Lung load, sample value/),
    ).toBeInTheDocument();
  });

  it('marks cached readings', () => {
    mockAir(
      reading({
        state: 'stale',
        source: 'Cached Open-Meteo model output',
        updatedLabel: 'Updated 3 hrs ago',
      }),
    );
    airHistory.mockReturnValue(availableHistory());
    const { container } = render(<SummaryScreen onTrends={() => undefined} />);
    expect(chips(container, 'cached').length).toBeGreaterThan(0);
    expect(
      within(container).getAllByText(/Cached model result/).length,
    ).toBeGreaterThan(0);
  });

  it('marks offline readings and never calls them modelled', () => {
    mockAir(
      reading({
        state: 'offline',
        updatedLabel: 'Offline · updated 3 hrs ago',
      }),
      { online: false },
    );
    airHistory.mockReturnValue(availableHistory());
    const { container } = render(<SummaryScreen onTrends={() => undefined} />);
    expect(chips(container, 'offline').length).toBeGreaterThan(0);
    expect(screen.getByText('Offline · updated 3 hrs ago')).toBeInTheDocument();
    // The hero also carries the provenance, the air card must not say Modelled for the current reading.
    expect(
      screen
        .getByRole('button', { name: /Air quality in Indiranagar/ })
        .querySelector('[data-chip="modelled"]'),
    ).toBeNull();
  });

  it('marks demo fixtures and keeps them from looking live', () => {
    mockAir(
      reading({
        state: 'demo',
        source: 'Illustrative Bengaluru fixture',
        updatedLabel: 'Demo data · not a live reading',
        aqi: 76,
        category: 'Moderate',
      }),
    );
    airHistory.mockReturnValue(availableHistory());
    const { container } = render(<SummaryScreen onTrends={() => undefined} />);
    expect(chips(container, 'demo').length).toBeGreaterThan(0);
    expect(
      screen.getByText('Demo data · not a live reading'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Demo fixture, not a live reading/),
    ).toBeInTheDocument();
    expect(
      screen
        .getByRole('button', { name: /Air quality in Indiranagar/ })
        .querySelector('[data-chip="modelled"]'),
    ).toBeNull();
  });

  it('shows an unavailable state when there is no AQI value', () => {
    mockAir(reading({ aqi: null, category: 'No current value' }));
    airHistory.mockReturnValue(availableHistory());
    render(<SummaryScreen onTrends={() => undefined} />);
    expect(
      screen.getByLabelText('Air comfort unavailable'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no AQI value for Indiranagar/i),
    ).toBeInTheDocument();
  });

  it('shows a retryable error when history fails and retries on demand', () => {
    mockAir(reading());
    airHistory.mockReturnValue({
      status: 'error',
      message: 'Air history request failed (503).',
    });
    render(<SummaryScreen onTrends={() => undefined} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Air history unavailable',
    );
    const calls = airHistory.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(airHistory.mock.calls.length).toBeGreaterThan(calls);
    // Air quality itself stays visible.
    expect(screen.getByText('Good')).toBeInTheDocument();
  });

  it('refreshes air data from the header button and disables it while loading', () => {
    const refresh = vi.fn();
    mockAir(reading(), { refresh });
    airHistory.mockReturnValue(availableHistory());
    const { rerender } = render(<SummaryScreen onTrends={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh air data' }));
    expect(refresh).toHaveBeenCalledTimes(1);

    mockAir(reading(), { refresh, loading: true });
    rerender(<SummaryScreen onTrends={() => undefined} />);
    expect(
      screen.getByRole('button', { name: 'Refreshing air data' }),
    ).toBeDisabled();
  });

  it('forwards profile and trends navigation', () => {
    const onProfile = vi.fn();
    const onTrends = vi.fn();
    mockAir(reading());
    airHistory.mockReturnValue(availableHistory());
    render(<SummaryScreen onProfile={onProfile} onTrends={onTrends} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open profile' }));
    fireEvent.click(
      screen.getByRole('button', { name: /Air quality in Indiranagar/ }),
    );
    expect(onProfile).toHaveBeenCalled();
    expect(onTrends).toHaveBeenCalled();
  });

  it('renders genuine 0 µg/m³ as 0 and null/missing pollutants as —', () => {
    const customReading = reading({
      pollutants: [
        {
          id: 'pm25',
          label: 'PM2.5',
          value: 0,
          unit: 'µg/m³',
          guide: 60,
          note: '',
        },
        {
          id: 'pm10',
          label: 'PM10',
          value: 0,
          unit: 'µg/m³',
          guide: 100,
          note: '',
        },
        { id: 'no2', label: 'NO₂', value: 31, unit: 'µg/m³', guide: 80, note: '' },
        { id: 'o3', label: 'O₃', value: null, unit: 'µg/m³', guide: 100, note: '' },
      ],
    });
    mockAir(customReading);
    airHistory.mockReturnValue(availableHistory());
    render(<SummaryScreen onTrends={() => undefined} />);

    // Pinned PM2.5 tile should render 0 and accessible description with 0
    expect(
      screen.getByLabelText(/PM2.5 0 micrograms per cubic metre/),
    ).toBeInTheDocument();

    // Pollutants row: O3 is missing so it renders '—'
    expect(screen.getByText('—')).toBeInTheDocument();
    // PM2.5 and PM10 render '0'
    const zeroElements = screen.getAllByText('0');
    expect(zeroElements.length).toBeGreaterThanOrEqual(1);
  });
});
