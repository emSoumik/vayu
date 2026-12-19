import { render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteOption } from '../../lib/routes';
import { loadAirMonitors } from '../../lib/air/monitors';
import { RouteMap } from './RouteMap';

const { mapTestState } = vi.hoisted(() => ({
  mapTestState: {
    failure: false,
    prefersReducedMotion: false,
    fitBounds: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

vi.mock('../../lib/air/monitors', () => ({ loadAirMonitors: vi.fn() }));

vi.mock('@/components/ui/map', async () => {
  return {
    Map: ({
      children,
      fallback,
    }: {
      children: ReactNode;
      fallback?: ReactNode;
    }) => (
      <div data-testid="maplibre-map">
        {mapTestState.failure ? fallback : children}
      </div>
    ),
    MapControls: () => <div data-testid="map-controls" />,
    MapGeoJSON: ({
      data,
      onClick,
    }: {
      data: { features: Array<{ properties: Record<string, unknown> }> };
      onClick?: (event: {
        feature: { properties: Record<string, unknown> };
      }) => void;
    }) => (
      <div data-testid="map-geojson">
        {data.features.map((feature) => (
          <button
            key={String(feature.properties.id)}
            type="button"
            onClick={() => onClick?.({ feature })}
          >
            {String(feature.properties.rating)} segment
          </button>
        ))}
      </div>
    ),
    MapDirections: ({
      title,
      origin,
      destination,
      options,
      selectedId,
      onSelect,
      description,
      footer,
    }: {
      title?: ReactNode;
      origin?: ReactNode;
      destination?: ReactNode;
      options: Array<{
        id: string;
        label: ReactNode;
        description?: ReactNode;
        meta?: ReactNode;
        badge?: ReactNode;
        accentColor?: string;
      }>;
      selectedId?: string | null;
      onSelect?: (id: string) => void;
      description?: ReactNode;
      footer?: ReactNode;
    }) => (
      <aside aria-label="Route choices on map">
        <h2>{title}</h2>
        <p>
          {origin} to {destination}
        </p>
        {description}
        <div role="radiogroup">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selectedId === option.id}
              data-accent={option.accentColor}
              onClick={() => onSelect?.(option.id)}
            >
              {option.label} {option.badge} {option.description} {option.meta}
            </button>
          ))}
        </div>
        {footer}
      </aside>
    ),
    MapMarker: ({
      children,
      onClick,
    }: {
      children: ReactNode;
      onClick?: () => void;
    }) => (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
    MapRoute: (props: {
      id?: string;
      color?: string;
      width?: number;
      dashArray?: [number, number];
      onClick?: () => void;
    }) => (
      <button
        type="button"
        data-testid={props.id}
        data-color={props.color}
        data-width={props.width}
        data-dash={props.dashArray?.join(',') ?? ''}
        onClick={props.onClick}
      />
    ),
    MarkerContent: ({ children }: { children: ReactNode }) => <>{children}</>,
    MarkerLabel: ({ children }: { children: ReactNode }) => <>{children}</>,
    MarkerTooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
    useMap: () => ({
      map: {
        fitBounds: mapTestState.fitBounds,
        getContainer: () => ({ clientHeight: 250 }),
        on: mapTestState.on,
        off: mapTestState.off,
      },
      isLoaded: true,
    }),
    usePrefersReducedMotion: () => mapTestState.prefersReducedMotion,
  };
});

const routes: RouteOption[] = [
  {
    id: 'clean',
    name: 'Quiet streets',
    geometry: [
      [77.6, 12.97],
      [77.62, 12.98],
    ],
    durationSeconds: 1740,
    distanceMeters: 6900,
    durationMinutes: 29,
    distanceKm: 6.9,
    pollution: {
      pm25: 18,
      sourceMix: 'observed',
      confidence: 'high',
      sampleCount: 1,
      observedSampleCount: 1,
      modelledSampleCount: 0,
      unratedSampleCount: 0,
      monitorCount: 1,
      timestamps: { observedAt: '2026-08-13T05:00:00.000Z', modelledAt: null },
    },
    flags: { cleanest: true, fastest: false, direct: false },
    visualRole: 'cleanest',
    attribution: 'openrouteservice',
  },
  {
    id: 'unrated',
    name: 'Unknown coverage',
    geometry: [
      [77.6, 12.97],
      [77.63, 12.985],
    ],
    durationSeconds: 1320,
    distanceMeters: 5800,
    durationMinutes: 22,
    distanceKm: 5.8,
    pollution: {
      pm25: null,
      sourceMix: 'unrated',
      confidence: 'unrated',
      sampleCount: 1,
      observedSampleCount: 0,
      modelledSampleCount: 0,
      unratedSampleCount: 1,
      monitorCount: 0,
      timestamps: { observedAt: null, modelledAt: null },
    },
    flags: { cleanest: false, fastest: true, direct: true },
    visualRole: 'unrated',
    attribution: 'openrouteservice',
  },
];

const observedMonitor = {
  id: 'cpcb-1',
  name: 'Bengaluru Central',
  latitude: 12.974,
  longitude: 77.61,
  provider: 'CPCB',
  pollutants: { pm2_5: { concentration: 21, unit: 'µg/m³' } },
  measuredAt: '2026-08-13T05:00:00.000Z',
  fetchedAt: '2026-08-13T05:05:00.000Z',
  stale: false,
  dataKind: 'observed' as const,
};

describe('RouteMap', () => {
  beforeEach(() => {
    vi.mocked(loadAirMonitors).mockReset();
    mapTestState.failure = false;
    mapTestState.prefersReducedMotion = false;
    mapTestState.fitBounds.mockReset();
    mapTestState.on.mockReset();
    mapTestState.off.mockReset();
  });

  it('renders selected cream/color casings, role colors, and an unrated dashed route', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    const onSelectRoute = vi.fn();
    const user = userEvent.setup();
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={onSelectRoute}
        onLocate={vi.fn()}
      />,
    );

    expect(screen.getByTestId('clean-casing')).toHaveAttribute(
      'data-color',
      '#FFFFFF',
    );
    expect(screen.getByTestId('clean-casing')).toHaveAttribute(
      'data-width',
      '10',
    );
    expect(screen.getByTestId('clean-line')).toHaveAttribute(
      'data-color',
      '#22A04B',
    );
    expect(screen.getByTestId('clean-line')).toHaveAttribute('data-width', '7');
    expect(screen.getByTestId('unrated-casing')).toHaveAttribute(
      'data-width',
      '7',
    );
    expect(screen.getByTestId('unrated-line')).toHaveAttribute(
      'data-color',
      '#6E7191',
    );
    expect(screen.getByTestId('unrated-line')).toHaveAttribute(
      'data-dash',
      '2,2',
    );
    await user.click(screen.getByTestId('unrated-line'));
    expect(onSelectRoute).toHaveBeenCalledWith('unrated');
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('lets lineColor override the line hue and falls back to the role colour on undefined', () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        lineColor={(route, selected) =>
          route.id === 'clean' ? (selected ? '#D4A514' : '#9AA3B5') : undefined
        }
      />,
    );
    expect(screen.getByTestId('clean-line')).toHaveAttribute(
      'data-color',
      '#D4A514',
    );
    expect(screen.getByTestId('unrated-line')).toHaveAttribute(
      'data-color',
      '#6E7191',
    );
  });

  it('renders and inspects versioned segment evidence when the route service provides it', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    const routeWithSegments: RouteOption = {
      ...routes[0],
      mapData: {
        schemaVersion: 1,
        algorithmVersion: 'route-samples-v1',
        generatedAt: '2026-08-13T05:05:00.000Z',
        expiresAt: '2099-08-13T06:35:00.000Z',
        coverage: {
          totalSamples: 2,
          ratedSamples: 2,
          observedSamples: 1,
          modelledSamples: 1,
          unratedSamples: 0,
          ratedFraction: 1,
          observedFraction: 0.5,
          modelledFraction: 0.5,
        },
        uncertainty: { level: 'medium', unratedFraction: 0 },
        samples: [],
        segments: [
          {
            id: 'clean:segment:1',
            geometry: { type: 'LineString', coordinates: routes[0].geometry },
            startSampleIndex: 0,
            endSampleIndex: 1,
            rating: 'lowest',
            summary: {
              estimatedPm25: 18,
              sourceMix: 'mixed',
              sampleCount: 2,
              observedSampleCount: 1,
              modelledSampleCount: 1,
              unratedSampleCount: 0,
              sourceIds: ['cpcb-1', 'open-meteo'],
              timestamps: {
                observedAt: '2026-08-13T05:00:00.000Z',
                modelledAt: '2026-08-13T05:05:00.000Z',
              },
              validAt: '2026-08-13T05:05:00.000Z',
            },
          },
        ],
      },
    };
    const user = userEvent.setup();
    render(
      <RouteMap
        routes={[routeWithSegments]}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onLocate={vi.fn()}
        showDirections
      />,
    );

    expect(screen.getByTestId('map-geojson')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Segment 1: lowest' }));
    expect(
      screen.getByRole('complementary', {
        name: 'Selected road segment data',
      }),
    ).toHaveTextContent('Mean PM2.5 18 µg/m³');
    expect(screen.getByText(/not a street-level measurement/i)).toBeVisible();
  });

  it('does not paint expired segment estimates as current', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    const expiredRoute: RouteOption = {
      ...routes[0],
      mapData: {
        schemaVersion: 1,
        algorithmVersion: 'route-samples-v1',
        generatedAt: '2025-01-01T00:00:00.000Z',
        expiresAt: '2025-01-01T00:15:00.000Z',
        coverage: {
          totalSamples: 0,
          ratedSamples: 0,
          observedSamples: 0,
          modelledSamples: 0,
          unratedSamples: 0,
          ratedFraction: 0,
          observedFraction: 0,
          modelledFraction: 0,
        },
        uncertainty: { level: 'unrated', unratedFraction: 1 },
        samples: [],
        segments: [],
      },
    };

    render(
      <RouteMap
        routes={[expiredRoute]}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onLocate={vi.fn()}
        showDirections
      />,
    );

    expect(screen.queryByTestId('map-geojson')).not.toBeInTheDocument();
    expect(screen.getByTestId('clean-line')).toBeInTheDocument();
    expect(screen.getByText(/segment estimates expired/i)).toBeVisible();
    expect(
      await screen.findByText(/no observed monitors were returned/i),
    ).toBeVisible();
  });

  it('keeps the map directions picker controlled and in sync with route-line clicks', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    const user = userEvent.setup();

    function ControlledRouteMap() {
      const [selectedRoute, setSelectedRoute] = useState('clean');
      return (
        <RouteMap
          routes={routes}
          selectedRoute={selectedRoute}
          onSelectRoute={setSelectedRoute}
          onLocate={vi.fn()}
          showDirections
          originLabel="Indiranagar"
          destinationLabel="Cubbon Park"
        />
      );
    }

    render(<ControlledRouteMap />);

    expect(
      screen.getByRole('heading', { name: 'Choose a road route' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Indiranagar to Cubbon Park')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Quiet streets/i }),
    ).toHaveAttribute('data-accent', '#22A04B');
    expect(screen.getByText(/29 min · 6\.9 km/i)).toBeInTheDocument();
    expect(screen.getByText(/Mean PM2\.5 18 µg\/m³/i)).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Quiet streets/i }),
    ).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByTestId('unrated-line'));
    expect(
      screen.getByRole('radio', { name: /Unknown coverage/i }),
    ).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('radio', { name: /Quiet streets/i }));
    expect(screen.getByTestId('clean-casing')).toHaveAttribute(
      'data-width',
      '10',
    );
  });

  it('labels routes, handles observed monitors, and delegates locate', async () => {
    const user = userEvent.setup();
    const onLocate = vi.fn();
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'available',
      monitors: [observedMonitor],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onLocate={onLocate}
      />,
    );

    expect(screen.getByLabelText('Route map')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByText('Bengaluru Central')).not.toHaveLength(0),
    );
    expect(screen.getByText(/CPCB.*PM2_5 21 µg\/m³/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(onLocate).toHaveBeenCalledOnce();
  });

  it('makes unavailable observed monitor data explicit', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'error',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
      message: 'Observed monitor request failed (503).',
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onLocate={vi.fn()}
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /observed monitor data is unavailable/i,
    );
  });

  it('keeps route selection and location available when the map cannot render', async () => {
    mapTestState.failure = true;
    const onSelectRoute = vi.fn();
    const onLocate = vi.fn();
    const user = userEvent.setup();
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={onSelectRoute}
        onLocate={onLocate}
        showDirections
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      /route choices and trip details are still available/i,
    );
    await user.click(screen.getByRole('radio', { name: /unknown coverage/i }));
    expect(onSelectRoute).toHaveBeenCalledWith('unrated');
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(onLocate).toHaveBeenCalledOnce();
  });

  it('fits routes without animation when reduced motion is preferred', async () => {
    mapTestState.prefersReducedMotion = true;
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onLocate={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(mapTestState.fitBounds).toHaveBeenCalledWith(
        [
          [77.6, 12.97],
          [77.63, 12.985],
        ],
        expect.objectContaining({ duration: 0 }),
      ),
    );
  });

  it('reports a map tap through onPick only while picking mode is on, and removes the listener after', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    const onPick = vi.fn();
    const { rerender } = render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onPick={onPick}
      />,
    );
    expect(mapTestState.on).not.toHaveBeenCalled();
    expect(screen.queryByText(/tap the map/i)).not.toBeInTheDocument();

    rerender(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onPick={onPick}
        pickingMode
      />,
    );
    expect(screen.getByText(/tap the map to set the point/i)).toBeVisible();
    expect(mapTestState.on).toHaveBeenCalledWith('click', expect.any(Function));
    const handler = mapTestState.on.mock.calls[0][1] as (e: {
      lngLat: { lat: number; lng: number };
    }) => void;
    handler({ lngLat: { lat: 12.97, lng: 77.6 } });
    expect(onPick).toHaveBeenCalledWith(12.97, 77.6);

    rerender(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
        onPick={onPick}
      />,
    );
    expect(mapTestState.off).toHaveBeenCalledWith('click', handler);
    await screen.findByText(/no observed monitors were returned/i);
  });

  it('frames the chosen endpoints and shows origin and destination markers before any route loads', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={[]}
        selectedRoute=""
        onSelectRoute={vi.fn()}
        origin={{ latitude: 12.9784, longitude: 77.6408 }}
        destination={{ latitude: 12.9763, longitude: 77.5929 }}
      />,
    );
    expect(
      screen.getByRole('img', { name: 'Route origin' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Route destination' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mapTestState.fitBounds).toHaveBeenCalledWith(
        [
          [77.5929, 12.9763],
          [77.6408, 12.9784],
        ],
        expect.objectContaining({ maxZoom: 15 }),
      ),
    );
    expect(loadAirMonitors).toHaveBeenCalledWith(
      expect.objectContaining({ latitude: 12.9784, longitude: 77.6408 }),
    );
  });

  it('omits the locate control when no handler is supplied', async () => {
    vi.mocked(loadAirMonitors).mockResolvedValue({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
    render(
      <RouteMap
        routes={routes}
        selectedRoute="clean"
        onSelectRoute={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'Use my location' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Fit routes in map' }),
    ).toBeInTheDocument();
    await screen.findByText(/no observed monitors were returned/i);
  });
});
