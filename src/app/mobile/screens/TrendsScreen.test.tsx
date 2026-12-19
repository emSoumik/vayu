import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AirReading } from '../../components/now/airReading';
import type { AirDaySummary, AirHistoryPoint } from '../../lib/air';
import { useAirHistory, useAirQuality } from '../../hooks';
import { TrendsScreen } from './TrendsScreen';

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

const reading: AirReading = {
  state: 'fresh',
  aqi: 42,
  category: 'Good',
  observedAt: null,
  source: 'Open-Meteo modelled air data',
  confidence: 'Medium',
  location: 'Home model point',
  updatedLabel: 'Updated just now',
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
    { id: 'no2', label: 'NO₂', value: 85, unit: 'µg/m³', guide: 80, note: '' },
    { id: 'o3', label: 'O₃', value: null, unit: 'µg/m³', guide: 100, note: '' },
  ],
};

const pt = (hour: number, usAqi: number): AirHistoryPoint => ({
  time: `2026-11-13T${String(hour).padStart(2, '0')}:00`,
  usAqi,
  pm25: null,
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

const available = (source: 'live' | 'cached' = 'live') =>
  ({
    status: 'available' as const,
    history: {
      location: { latitude: 12.97, longitude: 77.64 },
      fetchedAt: '2026-11-13T09:00:00.000Z',
      source,
      hourly: [],
      today: [
        pt(6, 40),
        pt(9, 55),
        pt(12, 91),
        pt(15, 70),
        pt(18, 52),
        pt(22, 45),
      ],
      days: [
        day('2026-11-07', 80, 120),
        day('2026-11-08', 30, 52),
        day('2026-11-09', 60, 90),
        day('2026-11-10', 70, 95),
        day('2026-11-11', 55, 80),
        day('2026-11-12', 110, 160),
        day('2026-11-13', 64, 91, 12),
      ],
    },
  }) satisfies ReturnType<typeof useAirHistory>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 13, 14, 0));
  airQuality.mockReturnValue({
    result: null,
    reading,
    loading: false,
    online: true,
    refresh: vi.fn(),
  });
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

describe('TrendsScreen', () => {
  it('shows layout-matching skeletons while loading', () => {
    airHistory.mockReturnValue({ status: 'loading' });
    render(<TrendsScreen />);
    expect(
      screen.getByRole('status', { name: /Loading today/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Modelled · Open-Meteo/)).not.toBeInTheDocument();
  });

  it('renders the day view from real history with a source footnote', () => {
    airHistory.mockReturnValue(available());
    render(<TrendsScreen />);
    expect(screen.getByText('Peak AQI')).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Hourly US AQI for today\. Peak 91 around 12 PM/),
    ).toBeInTheDocument();
    expect(screen.getByText('Modelled ahead')).toBeInTheDocument();
    expect(screen.getByText(/Modelled · Open-Meteo/)).toBeInTheDocument();
    // Pollutants come from the live reading and flag an exceeded guide.
    expect(screen.getByText(/Above guide/)).toBeInTheDocument();
    expect(screen.getByText(/Unavailable/)).toBeInTheDocument();
    // No invented stats from the old design.
    expect(screen.queryByText(/breath/i)).not.toBeInTheDocument();
  });

  it('lets the keyboard step through hours', () => {
    airHistory.mockReturnValue(available());
    render(<TrendsScreen />);
    const chart = screen.getByRole('group', {
      name: /Hourly US AQI for today/,
    });
    chart.focus();
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    // The current hour (2 PM) has no sample, so it starts on the peak (12 PM) and steps to the previous rated hour.
    expect(screen.getByText('9 AM')).toBeInTheDocument();
  });

  it('renders the week view with daily means, max markers and a selectable readout', () => {
    airHistory.mockReturnValue(available());
    render(<TrendsScreen />);
    fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
    // AnimatePresence mode="wait" keeps the old view until its exit finishes; wait on the new one.
    return screen.findByText(/Average of 7 days/).then(() => {
      const bars = screen.getAllByRole('button', { name: /mean AQI/ });
      expect(bars).toHaveLength(7);
      expect(
        screen.getByRole('button', {
          name: /Thursday: mean AQI 110, maximum 160/,
        }),
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', { name: /Sunday: mean AQI 30, maximum 52/ }),
      );
      expect(
        screen.getByText(/mean 30, max 52 around 1 PM/),
      ).toBeInTheDocument();
      expect(screen.getByText('Days mean over 100')).toBeInTheDocument();
    });
  });

  it('marks cached history', () => {
    airHistory.mockReturnValue(available('cached'));
    const { container } = render(<TrendsScreen />);
    expect(container.querySelector('[data-chip="cached"]')).not.toBeNull();
    expect(screen.getByText(/Saved copy from/)).toBeInTheDocument();
  });

  it('shows a designed error with retry', () => {
    airHistory.mockReturnValue({
      status: 'error',
      message: 'Air history request failed (503).',
    });
    render(<TrendsScreen />);
    expect(screen.getByRole('alert')).toHaveTextContent('Trends unavailable');
    expect(screen.getByRole('alert')).toHaveTextContent('503');
    const calls = airHistory.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(airHistory.mock.calls.length).toBeGreaterThan(calls);
  });

  it('renders a genuine 0 µg/m³ measurement as 0 with Within guide and missing data as — with Unavailable', () => {
    airQuality.mockReturnValue({
      result: null,
      loading: false,
      online: true,
      refresh: () => undefined,
      reading: {
        ...reading,
        pollutants: [
          { id: 'pm25', label: 'PM2.5', value: 0, unit: 'µg/m³', guide: 60, note: '' },
          { id: 'o3', label: 'O₃', value: null, unit: 'µg/m³', guide: 100, note: '' },
        ],
      },
    });
    airHistory.mockReturnValue(available());
    render(<TrendsScreen />);

    // 0 is displayed as a valid numeric measurement with 'Within guide'
    expect(screen.getByText(/Within guide/)).toBeInTheDocument();
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(1);

    // null is displayed as '—' with 'Unavailable'
    expect(screen.getByText(/Unavailable/)).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
