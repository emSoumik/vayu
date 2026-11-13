import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mapRecords, MockMap } = vi.hoisted(() => {
  const mapRecords: MockMap[] = [];

  class MockMap {
    static instances = mapRecords;
    readonly canvas = document.createElement('canvas');
    readonly layers = new globalThis.Map<string, Record<string, unknown>>();
    readonly sources = new globalThis.Map<
      string,
      { setData: ReturnType<typeof vi.fn> }
    >();
    readonly listeners = new globalThis.Map<
      string,
      Set<(...args: unknown[]) => void>
    >();
    on = vi.fn(
      (event: string, layerOrHandler: unknown, maybeHandler?: unknown) => {
        const handler =
          typeof layerOrHandler === 'function' ? layerOrHandler : maybeHandler;
        if (typeof handler === 'function') {
          const handlers = this.listeners.get(event) ?? new Set();
          handlers.add(handler as (...args: unknown[]) => void);
          this.listeners.set(event, handlers);
          if (event === 'load' || event === 'style.load')
            (handler as () => void)();
        }
        return this;
      },
    );
    off = vi.fn(
      (event: string, layerOrHandler: unknown, maybeHandler?: unknown) => {
        const handler =
          typeof layerOrHandler === 'function' ? layerOrHandler : maybeHandler;
        if (typeof handler === 'function')
          this.listeners
            .get(event)
            ?.delete(handler as (...args: unknown[]) => void);
        return this;
      },
    );
    remove = vi.fn();
    isMoving = vi.fn(() => false);
    getCenter = vi.fn(() => ({ lng: 77.6, lat: 12.97 }));
    getZoom = vi.fn(() => 13);
    getBearing = vi.fn(() => 0);
    getPitch = vi.fn(() => 0);
    jumpTo = vi.fn();
    setStyle = vi.fn();
    addSource = vi.fn((id: string) =>
      this.sources.set(id, { setData: vi.fn() }),
    );
    addLayer = vi.fn((layer: Record<string, unknown>, beforeId?: string) => {
      void beforeId;
      return this.layers.set(layer.id as string, layer);
    });
    getSource = vi.fn((id: string) => this.sources.get(id));
    getLayer = vi.fn((id: string) => this.layers.get(id));
    removeLayer = vi.fn((id: string) => this.layers.delete(id));
    removeSource = vi.fn((id: string) => this.sources.delete(id));
    setPaintProperty = vi.fn();
    setFeatureState = vi.fn();
    getCanvas = vi.fn(() => this.canvas);
    constructor() {
      mapRecords.push(this);
    }
  }

  return { mapRecords, MockMap };
});

vi.mock('maplibre-gl', () => ({
  Map: MockMap,
  setWorkerUrl: vi.fn(),
}));

import { Map, MapGeoJSON, type MapGeoJSONProps } from './map';

const firstData = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { width: 2 },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [77.6, 12.97],
          [77.61, 12.98],
        ],
      },
    },
  ],
};
const secondData = {
  ...firstData,
  features: [
    ...firstData.features,
    { ...firstData.features[0], properties: { width: 4 } },
  ],
};
const mainPaint: NonNullable<MapGeoJSONProps['linePaint']> = {
  'line-color': ['get', 'color'],
  'line-width': ['get', 'width'],
};
const casingPaint: NonNullable<MapGeoJSONProps['lineUnderlayPaint']> = {
  'line-color': ['get', 'casing'],
  'line-width': ['+', ['get', 'width'], 4],
};

function GeoJSONHarness({
  data = firstData,
  lineUnderlayPaint,
  id = 'roads',
}: {
  data?: typeof firstData;
  lineUnderlayPaint?: typeof casingPaint;
  id?: string;
}) {
  return (
    <Map blank>
      <MapGeoJSON
        id={id}
        data={data}
        fillPaint={false}
        linePaint={mainPaint}
        lineUnderlayPaint={lineUnderlayPaint}
        interactive
      />
    </Map>
  );
}

describe('MapGeoJSON line underlay', () => {
  beforeEach(() => mapRecords.splice(0));

  it('renders expression-driven casing below the primary line and binds interactions to the primary line', async () => {
    const { unmount } = render(
      <GeoJSONHarness lineUnderlayPaint={casingPaint} />,
    );
    await waitFor(() => expect(mapRecords).toHaveLength(1));
    const map = mapRecords[0];

    await waitFor(() =>
      expect(map.layers.has('geojson-line-roads')).toBe(true),
    );
    expect(map.addLayer.mock.calls.map(([layer]) => layer.id)).toEqual([
      'geojson-line-underlay-roads',
      'geojson-line-roads',
    ]);
    expect(map.layers.get('geojson-line-underlay-roads')?.paint).toEqual(
      casingPaint,
    );
    expect(map.layers.get('geojson-line-roads')?.paint).toEqual({
      'line-color': ['get', 'color'],
      'line-width': ['get', 'width'],
    });
    expect(map.on).toHaveBeenCalledWith(
      'mousemove',
      'geojson-line-roads',
      expect.any(Function),
    );
    expect(map.on).not.toHaveBeenCalledWith(
      'mousemove',
      'geojson-line-underlay-roads',
      expect.any(Function),
    );

    unmount();
    expect(map.removeLayer.mock.calls.map(([id]) => id)).toEqual([
      'geojson-line-roads',
      'geojson-line-underlay-roads',
    ]);
    expect(map.removeSource).toHaveBeenCalledWith('geojson-source-roads');
  });

  it('inserts a newly enabled casing beneath an existing main line and synchronizes data and paint updates', async () => {
    const { rerender } = render(<GeoJSONHarness />);
    await waitFor(() =>
      expect(mapRecords[0]?.layers.has('geojson-line-roads')).toBe(true),
    );
    const map = mapRecords[0];

    rerender(
      <GeoJSONHarness data={secondData} lineUnderlayPaint={casingPaint} />,
    );

    await waitFor(() =>
      expect(map.layers.has('geojson-line-underlay-roads')).toBe(true),
    );
    const underlayAdd = map.addLayer.mock.calls.find(
      ([layer]) => layer.id === 'geojson-line-underlay-roads',
    );
    expect(underlayAdd?.[1]).toBe('geojson-line-roads');
    expect(
      map.sources.get('geojson-source-roads')?.setData,
    ).toHaveBeenCalledWith(secondData);
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      'geojson-line-underlay-roads',
      'line-width',
      ['+', ['get', 'width'], 4],
    );
  });

  it('removes the prior source and layers when the application id changes', async () => {
    const { rerender } = render(
      <GeoJSONHarness id="route-a" lineUnderlayPaint={casingPaint} />,
    );
    await waitFor(() =>
      expect(mapRecords[0]?.sources.has('geojson-source-route-a')).toBe(true),
    );
    const map = mapRecords[0];
    rerender(<GeoJSONHarness id="route-b" lineUnderlayPaint={casingPaint} />);
    await waitFor(() =>
      expect(map.sources.has('geojson-source-route-b')).toBe(true),
    );
    expect(map.sources.has('geojson-source-route-a')).toBe(false);
    expect(map.layers.has('geojson-line-route-a')).toBe(false);
    expect(map.layers.has('geojson-line-underlay-route-a')).toBe(false);
  });
});
