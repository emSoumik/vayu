import * as MapLibreGL from 'maplibre-gl';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MapPin } from 'lucide-react';
import { cn } from '../../../lib/utils';
import {
  MapContext,
  blankMapStyle,
  defaultStyles,
  isFatalMapError,
  useResolvedTheme,
  useStableValue,
  type MapRef,
  type MapStyleOption,
  type MapViewport,
  type Theme,
} from './context';

type MapProps = {
  children?: ReactNode;
  /** Additional CSS classes for the map container */
  className?: string;
  /**
   * Theme for the map. If not provided, automatically detects system preference.
   * Pass your theme value here.
   */
  theme?: Theme;
  /** Custom map styles for light and dark themes. Overrides the default Carto styles. */
  styles?: {
    light?: MapStyleOption;
    dark?: MapStyleOption;
  };
  /**
   * Use a transparent, tile-less basemap instead of the default Carto street
   * basemap — a blank canvas. Used alone it renders nothing; add your own
   * layers on top (`<MapGeoJSON>`, `<MapArc>`, markers, etc.). Ideal for data
   * visualizations (choropleths, arcs, dot maps).
   * Ignored when an explicit `styles` prop is provided.
   */
  blank?: boolean;
  /** Map projection type. Use `{ type: "globe" }` for 3D globe view. */
  projection?: MapLibreGL.ProjectionSpecification;
  /**
   * Controlled viewport. When provided with onViewportChange,
   * the map becomes controlled and viewport is driven by this prop.
   */
  viewport?: Partial<MapViewport>;
  /**
   * Callback fired continuously as the viewport changes (pan, zoom, rotate, pitch).
   * Can be used standalone to observe changes, or with `viewport` prop
   * to enable controlled mode where the map viewport is driven by your state.
   */
  onViewportChange?: (viewport: MapViewport) => void;
  /** Show a loading indicator on the map */
  loading?: boolean;
  /**
   * Content shown when MapLibre cannot initialize or loses its WebGL context.
   * It stays outside the map lifecycle, so callers can preserve route controls
   * and other non-map tasks on unsupported devices.
   */
  fallback?: ReactNode;
  /** Called for every MapLibre error event (failed tiles, styles, sprites). */
  onMapError?: (event: { error?: unknown } & Record<string, unknown>) => void;
  /** Called each time a style finishes loading, including after a swap. */
  onStyleLoad?: () => void;
} & Omit<MapLibreGL.MapOptions, 'container' | 'style'>;

function DefaultLoader() {
  return (
    <div className="bg-background/50 absolute inset-0 z-10 flex items-center justify-center backdrop-blur-xs">
      <div className="flex gap-1">
        <span className="bg-muted-foreground/60 size-1.5 animate-pulse motion-reduce:animate-none rounded-full" />
        <span className="bg-muted-foreground/60 size-1.5 animate-pulse motion-reduce:animate-none rounded-full [animation-delay:150ms]" />
        <span className="bg-muted-foreground/60 size-1.5 animate-pulse motion-reduce:animate-none rounded-full [animation-delay:300ms]" />
      </div>
    </div>
  );
}

function getViewport(map: MapLibreGL.Map): MapViewport {
  const center = map.getCenter();
  return {
    center: [center.lng, center.lat],
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

const Map = forwardRef<MapRef, MapProps>(function Map(
  {
    children,
    className,
    theme: themeProp,
    styles,
    blank = false,
    projection,
    viewport,
    onViewportChange,
    loading = false,
    fallback,
    onMapError,
    onStyleLoad,
    ...props
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<MapLibreGL.Map | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const [mapFailure, setMapFailure] = useState<string | null>(null);
  const [pendingStyle, setPendingStyle] = useState<MapStyleOption | null>(null);
  const currentStyleRef = useRef<MapStyleOption | null>(null);
  const styleSwapInFlightRef = useRef(false);
  const internalUpdateRef = useRef(false);
  const resolvedTheme = useResolvedTheme(themeProp);

  const isControlled = viewport !== undefined && onViewportChange !== undefined;

  const onViewportChangeRef = useRef(onViewportChange);
  onViewportChangeRef.current = onViewportChange;
  const onMapErrorRef = useRef(onMapError);
  onMapErrorRef.current = onMapError;
  const onStyleLoadRef = useRef(onStyleLoad);
  onStyleLoadRef.current = onStyleLoad;

  const stableStyles = useStableValue(styles);

  const mapStyles = useMemo(() => {
    // Explicit styles win. Otherwise `blank` opts into the transparent
    // tile-less basemap; with neither, fall back to the Carto defaults.
    if (stableStyles) {
      return {
        dark: stableStyles.dark ?? defaultStyles.dark,
        light: stableStyles.light ?? defaultStyles.light,
      };
    }
    if (blank) {
      return { dark: blankMapStyle, light: blankMapStyle };
    }
    return defaultStyles;
  }, [stableStyles, blank]);

  // Expose the map instance to the parent component
  useImperativeHandle(ref, () => mapInstance as MapLibreGL.Map, [mapInstance]);

  // Initialize the map
  useEffect(() => {
    if (!containerRef.current) return;

    const initialStyle =
      resolvedTheme === 'dark' ? mapStyles.dark : mapStyles.light;
    currentStyleRef.current = initialStyle;

    let map: MapLibreGL.Map;
    try {
      map = new MapLibreGL.Map({
        container: containerRef.current,
        style: initialStyle,
        renderWorldCopies: false,
        attributionControl: {
          compact: true,
        },
        ...props,
        ...viewport,
      });
    } catch {
      // Constructor errors cover unsupported WebGL and worker/GPU setup
      // failures before MapLibre can emit an event.
      setMapFailure('Map unavailable on this device.');
      setIsLoaded(false);
      setIsStyleLoaded(false);
      return;
    }

    let removed = false;
    const removeMap = () => {
      if (removed) return;
      removed = true;
      try {
        map.remove();
      } catch {
        // A context-loss path may have already invalidated MapLibre internals.
      }
    };

    const styleLoadHandler = () => {
      styleSwapInFlightRef.current = false;
      setIsStyleLoaded(true);
      onStyleLoadRef.current?.();
    };
    const loadHandler = () => setIsLoaded(true);
    const contextLostHandler = (event: Event) => {
      event.preventDefault();
      failMap('Map unavailable because its graphics context was lost.');
    };
    const errorHandler = (event: MapLibreGL.ErrorEvent) => {
      onMapErrorRef.current?.(event as unknown as Record<string, unknown>);
      if (isFatalMapError(event.error)) {
        failMap('Map unavailable because its graphics renderer stopped.');
      }
    };

    // Viewport change handler - skip if triggered by internal update
    const handleMove = () => {
      if (internalUpdateRef.current) return;
      onViewportChangeRef.current?.(getViewport(map));
    };

    const canvas = map.getCanvas();
    const failMap = (message: string) => {
      map.off('load', loadHandler);
      map.off('style.load', styleLoadHandler);
      map.off('move', handleMove);
      map.off('error', errorHandler);
      canvas.removeEventListener('webglcontextlost', contextLostHandler);
      removeMap();
      setMapInstance(null);
      setIsLoaded(false);
      setIsStyleLoaded(false);
      setMapFailure(message);
    };

    map.on('load', loadHandler);
    map.on('style.load', styleLoadHandler);
    map.on('move', handleMove);
    map.on('error', errorHandler);
    canvas.addEventListener('webglcontextlost', contextLostHandler);
    setMapInstance(map);

    return () => {
      map.off('load', loadHandler);
      map.off('style.load', styleLoadHandler);
      map.off('move', handleMove);
      map.off('error', errorHandler);
      canvas.removeEventListener('webglcontextlost', contextLostHandler);
      removeMap();
      setIsLoaded(false);
      setIsStyleLoaded(false);
      setMapInstance(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync controlled viewport to map
  useEffect(() => {
    if (!mapInstance || !isControlled || !viewport) return;
    if (mapInstance.isMoving()) return;

    const current = getViewport(mapInstance);
    const next = {
      center: viewport.center ?? current.center,
      zoom: viewport.zoom ?? current.zoom,
      bearing: viewport.bearing ?? current.bearing,
      pitch: viewport.pitch ?? current.pitch,
    };

    if (
      next.center[0] === current.center[0] &&
      next.center[1] === current.center[1] &&
      next.zoom === current.zoom &&
      next.bearing === current.bearing &&
      next.pitch === current.pitch
    ) {
      return;
    }

    internalUpdateRef.current = true;
    mapInstance.jumpTo(next);
    internalUpdateRef.current = false;
  }, [mapInstance, isControlled, viewport]);

  // Handle style change: close the gate (so layer children tear down and
  // re-add on the incoming style) - the swap itself is staged to the effect below.
  useEffect(() => {
    if (!mapInstance || !resolvedTheme) return;

    const newStyle =
      resolvedTheme === 'dark' ? mapStyles.dark : mapStyles.light;

    if (currentStyleRef.current === newStyle) return;

    currentStyleRef.current = newStyle;
    setIsStyleLoaded(false);
    setPendingStyle(newStyle);
  }, [mapInstance, resolvedTheme, mapStyles]);

  useEffect(() => {
    if (!mapInstance || !pendingStyle) return;

    setPendingStyle(null);
    styleSwapInFlightRef.current = true;
    // Full reload (no diff) so `style.load` fires deterministically. A
    // successful diff would never fire it, leaving isStyleLoaded stuck false.
    mapInstance.setStyle(pendingStyle, { diff: false });
  }, [mapInstance, pendingStyle]);

  // Sync projection when the prop changes after mount.
  useEffect(() => {
    if (!mapInstance || !isStyleLoaded || !projection) return;
    if (styleSwapInFlightRef.current) return;
    mapInstance.setProjection(projection);
  }, [mapInstance, isStyleLoaded, projection]);

  const contextValue = useMemo(
    () => ({
      map: mapInstance,
      isLoaded: isLoaded && isStyleLoaded,
      resolvedTheme,
    }),
    [mapInstance, isLoaded, isStyleLoaded, resolvedTheme],
  );

  return (
    <MapContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        className={cn('relative h-full w-full', className)}
      >
        {mapFailure ? (
          (fallback ?? (
            <div
              role="alert"
              className="bg-background/90 text-foreground absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 p-6 text-center"
            >
              <MapPin
                className="text-muted-foreground size-5"
                aria-hidden="true"
              />
              <p className="font-medium">Map unavailable</p>
              <p className="text-muted-foreground max-w-sm text-sm">
                Continue with the route details and controls below.
              </p>
            </div>
          ))
        ) : (
          <>
            {(!isLoaded || loading) && <DefaultLoader />}
            {/* SSR-safe: children render only when map is loaded on client */}
            {mapInstance && children}
          </>
        )}
      </div>
    </MapContext.Provider>
  );
});

export { Map };
export type { MapProps };
