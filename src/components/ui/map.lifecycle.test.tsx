import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mapRecords,
  markerRecords,
  popupRecords,
  mapMockState,
  MockMap,
  MockMarker,
  MockPopup,
} = vi.hoisted(() => {
  const mapRecords: MockMap[] = [];
  const markerRecords: MockMarker[] = [];
  const popupRecords: MockPopup[] = [];
  const mapMockState = { constructorError: null as Error | null };

  class MockMap {
    static instances = mapRecords;
    readonly canvas = document.createElement('canvas');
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
    zoomTo = vi.fn();
    fitBounds = vi.fn();
    getContainer = () => ({ clientHeight: 250 });
    resetNorthPitch = vi.fn();
    flyTo = vi.fn();
    setStyle = vi.fn();
    setProjection = vi.fn();
    addSource = vi.fn();
    addLayer = vi.fn();
    getSource = vi.fn(() => ({ setData: vi.fn() }));
    getLayer = vi.fn(() => ({}));
    removeLayer = vi.fn();
    removeSource = vi.fn();
    setPaintProperty = vi.fn();
    getCanvas = vi.fn(() => this.canvas);
    constructor() {
      if (mapMockState.constructorError) throw mapMockState.constructorError;
      mapRecords.push(this);
    }
  }

  class MockMarker {
    static instances = markerRecords;
    readonly element: HTMLDivElement;
    on = vi.fn(() => this);
    off = vi.fn(() => this);
    addTo = vi.fn(() => this);
    remove = vi.fn(() => this);
    setLngLat = vi.fn(() => this);
    getLngLat = vi.fn(() => ({ lng: 77.6, lat: 12.97 }));
    isDraggable = vi.fn(() => false);
    setDraggable = vi.fn(() => this);
    getOffset = vi.fn(() => ({ x: 0, y: 0 }));
    setOffset = vi.fn(() => this);
    getRotation = vi.fn(() => 0);
    setRotation = vi.fn(() => this);
    getRotationAlignment = vi.fn(() => 'auto');
    setRotationAlignment = vi.fn(() => this);
    getPitchAlignment = vi.fn(() => 'auto');
    setPitchAlignment = vi.fn(() => this);
    setPopup = vi.fn(() => this);
    constructor(options: { element: HTMLDivElement }) {
      this.element = options.element;
      markerRecords.push(this);
    }
    getElement = vi.fn(() => this.element);
  }

  class MockPopup {
    static instances = popupRecords;
    setMaxWidth = vi.fn(() => this);
    setDOMContent = vi.fn(() => this);
    setOffset = vi.fn(() => this);
    addTo = vi.fn(() => this);
    setLngLat = vi.fn(() => this);
    remove = vi.fn(() => this);
    constructor() {
      popupRecords.push(this);
    }
  }

  return {
    mapRecords,
    markerRecords,
    popupRecords,
    mapMockState,
    MockMap,
    MockMarker,
    MockPopup,
  };
});

vi.mock('maplibre-gl', () => ({
  Map: MockMap,
  Marker: MockMarker,
  Popup: MockPopup,
  setWorkerUrl: vi.fn(),
}));
vi.mock('../../app/lib/routes', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/lib/routes')>()),
  loadRoutes: vi.fn(),
}));

import { loadRoutes } from '../../app/lib/routes';
import { LanguageProvider } from '../../app/context/LanguageContext';
import { PlacesProvider } from '../../app/context/PlacesContext';
import { RoutesTab } from '../../app/mobile/routes/Routes';
import {
  Map,
  MapControls,
  MapMarker,
  MapRoute,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
} from './map';

function MapHarness() {
  return (
    <Map theme="light" center={[77.6, 12.97]} zoom={13}>
      <MapRoute
        id="lifecycle-route"
        coordinates={[
          [77.6, 12.97],
          [77.61, 12.98],
        ]}
      />
      <MapMarker longitude={77.6} latitude={12.97}>
        <MarkerContent>
          <span>Marker</span>
        </MarkerContent>
        <MarkerPopup>Popup</MarkerPopup>
        <MarkerTooltip>Tooltip</MarkerTooltip>
      </MapMarker>
    </Map>
  );
}

describe('Map lifecycle', () => {
  beforeEach(() => {
    mapRecords.splice(0);
    markerRecords.splice(0);
    popupRecords.splice(0);
    mapMockState.constructorError = null;
  });

  it('releases MapLibre maps, layers, markers, popups, and listeners on unmount', async () => {
    const { unmount } = render(<MapHarness />);
    await waitFor(() => expect(markerRecords).toHaveLength(1));

    const map = mapRecords[0];
    const marker = markerRecords[0];
    const removeElementListener = vi.spyOn(
      marker.element,
      'removeEventListener',
    );
    marker.element.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: true }),
    );
    expect(
      popupRecords.some((popup) => popup.addTo.mock.calls.length === 1),
    ).toBe(true);

    unmount();

    expect(map.remove).toHaveBeenCalledOnce();
    expect(map.off).toHaveBeenCalledWith('load', expect.any(Function));
    expect(map.off).toHaveBeenCalledWith('style.load', expect.any(Function));
    expect(map.off).toHaveBeenCalledWith('move', expect.any(Function));
    expect(map.removeLayer).toHaveBeenCalledWith('route-layer-lifecycle-route');
    expect(map.removeSource).toHaveBeenCalledWith(
      'route-source-lifecycle-route',
    );
    expect(map.off).toHaveBeenCalledWith(
      'click',
      'route-layer-lifecycle-route',
      expect.any(Function),
    );
    expect(marker.remove).toHaveBeenCalledOnce();
    expect(marker.setPopup).toHaveBeenLastCalledWith(null);
    expect(removeElementListener).toHaveBeenCalledWith(
      'click',
      expect.any(Function),
    );
    expect(removeElementListener).toHaveBeenCalledWith(
      'mouseenter',
      expect.any(Function),
    );
    expect(removeElementListener).toHaveBeenCalledWith(
      'mouseleave',
      expect.any(Function),
    );
    expect(marker.off).toHaveBeenCalledWith('dragstart', expect.any(Function));
    expect(marker.off).toHaveBeenCalledWith('drag', expect.any(Function));
    expect(marker.off).toHaveBeenCalledWith('dragend', expect.any(Function));
    expect(
      popupRecords.some((popup) => popup.remove.mock.calls.length === 1),
    ).toBe(true);
  });

  it('creates one fresh map per start and removes every instance across 12 start-stop cycles', async () => {
    for (let index = 0; index < 12; index += 1) {
      const instance = render(
        <Map theme="light" center={[77.6, 12.97]} zoom={13} />,
      );
      await waitFor(() => expect(mapRecords).toHaveLength(index + 1));
      instance.unmount();
      expect(mapRecords[index].remove).toHaveBeenCalledOnce();
      expect(
        mapRecords
          .slice(0, index + 1)
          .every((map) => map.remove.mock.calls.length === 1),
      ).toBe(true);
    }
  });

  it('renders caller-provided fallback content when MapLibre cannot initialize', async () => {
    mapMockState.constructorError = new Error('WebGL is not supported');
    render(
      <Map fallback={<p role="alert">Route controls remain available.</p>} />,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Route controls remain available.',
    );
    expect(mapRecords).toHaveLength(0);
  });

  it('removes a map after WebGL context loss but keeps ordinary tile errors recoverable', async () => {
    const { rerender } = render(<Map />);
    await waitFor(() => expect(mapRecords).toHaveLength(1));
    const map = mapRecords[0];

    act(() => {
      for (const handler of map.listeners.get('error') ?? []) {
        handler({ error: new Error('Failed to load tile 3/4/5') });
      }
    });
    expect(map.remove).not.toHaveBeenCalled();
    expect(screen.queryByText('Map unavailable')).not.toBeInTheDocument();

    act(() => {
      map.canvas.dispatchEvent(
        new Event('webglcontextlost', { cancelable: true }),
      );
    });
    await waitFor(() =>
      expect(screen.getByText('Map unavailable')).toBeInTheDocument(),
    );
    expect(map.remove).toHaveBeenCalledOnce();

    rerender(<></>);
    expect(map.remove).toHaveBeenCalledOnce();
  });

  it('uses instant MapControls camera changes when reduced motion is preferred', async () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string): MediaQueryList => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });

    try {
      render(
        <Map>
          <MapControls />
        </Map>,
      );
      await waitFor(() => expect(mapRecords).toHaveLength(1));
      screen.getByRole('button', { name: 'Zoom in' }).click();
      expect(mapRecords[0].zoomTo).toHaveBeenCalledWith(14, { duration: 0 });
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });
});

/** There is no trip until both ends are chosen: pick two saved places. */
async function chooseTrip() {
  const pick = async (button: string, place: RegExp) => {
    fireEvent.click(await screen.findByRole('button', { name: button }));
    fireEvent.click(await screen.findByRole('option', { name: place }));
  };
  await pick('Start: Choose a start', /^College/);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await pick('Choose a destination', /^Work/);
}

describe('Routes tab lifecycle', () => {
  beforeEach(() => {
    mapRecords.splice(0);
    markerRecords.splice(0);
    popupRecords.splice(0);
    vi.mocked(loadRoutes).mockReset();
    vi.mocked(loadRoutes).mockImplementation(
      () => new Promise<never>(() => undefined),
    );
  });

  it('aborts in-flight route work when unmounted and starts fresh on remount', async () => {
    const { rerender } = render(
      <LanguageProvider>
        <PlacesProvider>
          <RoutesTab />
        </PlacesProvider>
      </LanguageProvider>,
    );
    await chooseTrip();
    await waitFor(() => expect(loadRoutes).toHaveBeenCalledTimes(1));

    const firstRouteSignal = vi.mocked(loadRoutes).mock.calls[0]?.[0].signal;
    if (!firstRouteSignal)
      throw new Error('Routes did not create an abortable request.');
    rerender(<></>);
    await waitFor(() => expect(firstRouteSignal.aborted).toBe(true));

    rerender(
      <LanguageProvider>
        <PlacesProvider>
          <RoutesTab />
        </PlacesProvider>
      </LanguageProvider>,
    );
    await chooseTrip();
    await waitFor(() => expect(loadRoutes).toHaveBeenCalledTimes(2));

    const secondRouteSignal = vi.mocked(loadRoutes).mock.calls[1]?.[0].signal;
    if (!secondRouteSignal)
      throw new Error('Restarted Routes did not create an abortable request.');
    rerender(<></>);
    await waitFor(() => expect(secondRouteSignal.aborted).toBe(true));
  });
});
