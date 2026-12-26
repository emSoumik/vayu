/** The route map's frame. The map itself (MapLibre, a large download) loads lazily; until its tiles are drawn, a quiet placeholder holds the place at once: the basemap's ground colour with the trip's lines and endpoints, placed with the same fit the map will use, so the real map fades in under a line that does not move. */
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import type { RouteOption } from '../../lib/routes';
import { bandHue } from './colors';
import { COLORS } from '../theme';
import { fitProjector, type LngLat, type Pad } from './mapFit';
import { bandOf } from './stretches';

export type MapPad = Pad;

const loadMap = () => import('./AirMapGL');
const AirMapGL = lazy(loadMap);
/** While the map is held back, its code is fetched once the opening has settled. */
const WARM_MS = 1500;

/** Positron's land colour (sampled), so the swap to tiles has no step. */
export const MAP_GROUND = '#FAFAF8';
const ALT = '#A3AABA';
const FADE = 'opacity 200ms cubic-bezier(0.23,1,0.32,1)';

type Props = Omit<ComponentProps<typeof AirMapGL>, 'onLoaded' | 'height'> & {
  /** Something covers the map and there is no trip to draw: do not start it. */
  held: boolean;
};

function pathOf(
  coords: readonly LngLat[],
  at: (p: LngLat) => [number, number],
): string {
  let d = '';
  for (let i = 0; i < coords.length; i += 1) {
    const [x, y] = at(coords[i]);
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d;
}

/** The trip as the map will show it, drawn in SVG: grey alternatives under the selected line in its air colour. */
function Placeholder({
  routes,
  selectedId,
  o,
  d,
  pad,
  w,
  h,
}: {
  routes: readonly RouteOption[];
  selectedId: string | null;
  o?: LngLat;
  d?: LngLat;
  pad: Pad;
  w: number;
  h: number;
}) {
  const sel = routes.find((r) => r.id === selectedId) ?? routes[0];
  const at = useMemo(() => {
    const pts: LngLat[] = routes.flatMap((r) => r.geometry as LngLat[]);
    if (o) pts.push(o);
    if (d) pts.push(d);
    return fitProjector(pts, w, h, pad);
  }, [routes, o, d, w, h, pad]);
  if (!at) return null;
  const alts = routes.filter((r) => r !== sel);
  const selColor = sel ? bandHue(bandOf(sel.pollution.pm25)) : ALT;
  const [ox, oy] = o ? at(o) : [0, 0];
  const [dx, dy] = d ? at(d) : [0, 0];
  return (
    <svg
      width={w}
      height={h}
      style={{ position: 'absolute', inset: 0, display: 'block' }}
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {alts.map((r) => (
          <path
            key={r.id + 'c'}
            d={pathOf(r.geometry as LngLat[], at)}
            stroke="#fff"
            strokeWidth={7}
          />
        ))}
        {alts.map((r) => (
          <path
            key={r.id}
            d={pathOf(r.geometry as LngLat[], at)}
            stroke={ALT}
            strokeWidth={4}
          />
        ))}
        {sel && (
          <path
            d={pathOf(sel.geometry as LngLat[], at)}
            stroke="#fff"
            strokeWidth={10}
          />
        )}
        {sel && (
          <path
            d={pathOf(sel.geometry as LngLat[], at)}
            stroke={selColor}
            strokeWidth={6}
          />
        )}
      </g>
      {o && (
        <circle
          cx={ox}
          cy={oy}
          r={6}
          fill={COLORS.white}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
      )}
      {d && (
        <rect
          x={dx - 8}
          y={dy - 8}
          width={16}
          height={16}
          rx={4}
          fill={COLORS.ink}
          stroke={COLORS.white}
          strokeWidth={2.5}
        />
      )}
    </svg>
  );
}

export function AirMap({ held, ...props }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // wait: placeholder shown; fading: map drawn, placeholder fading out; gone: unmounted.
  const [phase, setPhase] = useState<'wait' | 'fading' | 'gone'>('wait');
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!held) return;
    const id = window.setTimeout(() => void loadMap().catch(() => {}), WARM_MS);
    return () => window.clearTimeout(id);
  }, [held]);
  useEffect(() => {
    // transitionend can be skipped (hidden tab): never leave the placeholder over the map.
    if (phase !== 'fading') return;
    const id = window.setTimeout(() => setPhase('gone'), 400);
    return () => window.clearTimeout(id);
  }, [phase]);
  const { routes, selectedId, origin, destination, pad } = props;
  const first =
    routes.find((r) => r.id === selectedId)?.geometry ?? routes[0]?.geometry;
  const o = useMemo<LngLat | undefined>(
    () => (origin ? [origin.longitude, origin.latitude] : first?.[0]),
    [origin, first],
  );
  const d = useMemo<LngLat | undefined>(
    () =>
      destination
        ? [destination.longitude, destination.latitude]
        : first?.at(-1),
    [destination, first],
  );
  return (
    <div
      ref={box}
      style={{ position: 'absolute', inset: 0, background: MAP_GROUND }}
    >
      {size.h > 0 && !held && (
        <Suspense fallback={null}>
          <AirMapGL
            {...props}
            height={size.h}
            onLoaded={() => setPhase((p) => (p === 'wait' ? 'fading' : p))}
          />
        </Suspense>
      )}
      {phase !== 'gone' && (
        <div
          aria-hidden="true"
          onTransitionEnd={() => setPhase('gone')}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            pointerEvents: 'none',
            background: MAP_GROUND,
            opacity: phase === 'fading' ? 0 : 1,
            transition: FADE,
          }}
        >
          <Placeholder
            routes={routes}
            selectedId={selectedId}
            o={o}
            d={d}
            pad={pad}
            w={size.w}
            h={size.h}
          />
        </div>
      )}
    </div>
  );
}
