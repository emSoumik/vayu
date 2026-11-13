import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  Check,
  Circle,
  CircleHelp,
  Leaf,
  MapPin,
  Navigation2,
  Route as RouteIcon,
  Send,
  WifiOff,
  Zap,
} from 'lucide-react';
import { RouteMap } from '../components/RouteMap';
import { PlacePicker } from '../components/PlacePicker';
import { RouteModeSwitch } from '../components/RouteModeSwitch';
import {
  RouteOptionRow,
  RouteSkeletonRow,
  RouteStatusCard,
  Chip,
} from '../components/RouteRows';
import {
  Button,
  Caption,
  EASE,
  FONT,
  Group,
  IconButton,
  LargeTitle,
  Page,
  Row,
  SYS,
  TEXT,
  UI,
  rgba,
  useT,
} from '../ui';
import { useRoutes } from '../../hooks/useRoutes';
import { useOnlineStatus } from '../../lib/air/connectivity';
import type { RouteOption, RouteTravelMode } from '../../lib/routes';
import { usePlaces } from '../../context/PlacesContext';
import { PRESET_LOCATIONS, type LocationPoint } from '../../data/navigation';
import {
  locationFromPlace,
  describeRouteError,
  pinnedLocation,
  rankRoutes,
  sameLocation,
  statusFromError,
  toRoutePoint,
  OUT_OF_BOUNDS_MESSAGE,
} from '../lib/routes-view';
import { buildWatchHandoff, sendWatchHandoff } from '../lib/handoff';

type PickTarget = 'start' | 'end';
type Notice = { id: number; text: string } | null;

const ROLE_ICON: Record<RouteOption['visualRole'], typeof Leaf> = {
  cleanest: Leaf,
  fastest: Zap,
  direct: Navigation2,
  standard: RouteIcon,
  unrated: CircleHelp,
};

const toPlace = (l: LocationPoint) => ({
  name: l.name,
  latitude: l.lat,
  longitude: l.lng,
});

/** First preset that is not the origin, so the first request is always a real journey. */
function defaultDestination(origin: LocationPoint): LocationPoint {
  const pick =
    PRESET_LOCATIONS.find((p) => !sameLocation(p, origin)) ??
    PRESET_LOCATIONS[0];
  return { name: pick.name, lat: pick.lat, lng: pick.lng };
}

export function RoutesScreen() {
  const { t } = useT();
  const online = useOnlineStatus();
  const { places, activePlace } = usePlaces();

  // Origin follows the active place until the person chooses another point.
  const [originOverride, setOriginOverride] = useState<LocationPoint | null>(
    null,
  );
  const origin = useMemo(
    () => originOverride ?? locationFromPlace(activePlace),
    [originOverride, activePlace],
  );
  const [destinationOverride, setDestinationOverride] =
    useState<LocationPoint | null>(null);
  const destination = useMemo(
    () => destinationOverride ?? defaultDestination(origin),
    [destinationOverride, origin],
  );

  const [mode, setMode] = useState<RouteTravelMode>('walk');
  const [pickerTarget, setPickerTarget] = useState<PickTarget | null>(null);
  const [pickingOnMap, setPickingOnMap] = useState<PickTarget | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sentKey, setSentKey] = useState<string | null>(null);
  const [sendFailed, setSendFailed] = useState(false);
  const [retryPause, setRetryPause] = useState(false);

  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pageRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) el.inert = pickerTarget !== null;
  }, [pickerTarget]);

  // Retry = one pause/resume cycle, which re-runs the hook's request.
  useEffect(() => {
    if (retryPause) setRetryPause(false);
  }, [retryPause]);

  const routesState = useRoutes(
    toRoutePoint(origin),
    toRoutePoint(destination),
    mode,
    pickerTarget === null && pickingOnMap === null && !retryPause,
  );
  const ranked = useMemo(
    () =>
      routesState.status === 'available' ? rankRoutes(routesState.routes) : [],
    [routesState],
  );
  const selected = ranked.find((r) => r.id === selectedId) ?? ranked[0];

  const noticeCounter = useRef(0);
  const showNotice = useCallback((text: string) => {
    noticeCounter.current += 1;
    setNotice({ id: noticeCounter.current, text });
  }, []);

  const handlePickerSelect = useCallback(
    (loc: LocationPoint) => {
      if (pickerTarget === 'start') setOriginOverride(loc);
      else setDestinationOverride(loc);
      setSelectedId(null);
      setNotice(null);
      setPickerTarget(null);
    },
    [pickerTarget],
  );
  const handlePickOnMap = useCallback(() => {
    setPickingOnMap(pickerTarget);
    setPickerTarget(null);
    setNotice(null);
  }, [pickerTarget]);
  const handleMapPick = useCallback(
    (lat: number, lng: number) => {
      const result = pinnedLocation(lat, lng);
      if (!result.ok) {
        showNotice(result.message);
        return;
      }
      if (pickingOnMap === 'start') setOriginOverride(result.point);
      else setDestinationOverride(result.point);
      setSelectedId(null);
      setNotice(null);
      setPickingOnMap(null);
    },
    [pickingOnMap, showNotice],
  );
  const handleLocate = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      showNotice(
        'Location is not available on this device. Pick a start point from the list instead.',
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const result = pinnedLocation(
          pos.coords.latitude,
          pos.coords.longitude,
        );
        if (!result.ok) {
          showNotice(OUT_OF_BOUNDS_MESSAGE);
          return;
        }
        setOriginOverride({ ...result.point, name: 'My location' });
        setSelectedId(null);
        setNotice(null);
      },
      () =>
        showNotice(
          'Could not get your location. Allow location access, or pick a start point from the list.',
        ),
      { maximumAge: 60_000, timeout: 10_000 },
    );
  }, [showNotice]);

  const swap = () => {
    setOriginOverride(destination);
    setDestinationOverride(origin);
    setSelectedId(null);
  };

  const keyNav = (fromId: string, direction: 1 | -1) => {
    const index = ranked.findIndex((r) => r.id === fromId);
    const next = ranked[(index + direction + ranked.length) % ranked.length];
    if (!next) return;
    setSelectedId(next.id);
    requestAnimationFrame(() =>
      pageRef.current
        ?.querySelector<HTMLElement>(
          `[data-route-row="${CSS.escape(next.id)}"]`,
        )
        ?.focus(),
    );
  };

  const currentKey = selected
    ? `${selected.id}|${origin.lat},${origin.lng}|${destination.lat},${destination.lng}|${mode}`
    : null;
  const sent = currentKey !== null && sentKey === currentKey;
  const sendToWatch = () => {
    if (!selected || !currentKey) return;
    const stored = sendWatchHandoff(
      buildWatchHandoff(selected, toPlace(origin), toPlace(destination)),
    );
    setSendFailed(!stored);
    setSentKey(stored ? currentKey : null);
  };

  const pickingLabel = pickingOnMap === 'start' ? 'start' : 'destination';
  const loading =
    routesState.status === 'idle' || routesState.status === 'loading';
  const failure =
    routesState.status === 'error'
      ? statusFromError(describeRouteError(routesState.message), online)
      : null;
  const retryable =
    routesState.status === 'error'
      ? describeRouteError(routesState.message).retryable || !online
      : false;

  const endpoint = (which: PickTarget) => {
    const isStart = which === 'start';
    const pt = isStart ? origin : destination;
    return (
      <Row
        onClick={() => setPickerTarget(which)}
        role="button"
        minHeight={58}
        style={{ paddingRight: 64 }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minWidth: 0,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 22,
              display: 'flex',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {isStart ? (
              <Circle size={14} strokeWidth={3} color={SYS.mint} />
            ) : (
              <MapPin
                size={18}
                strokeWidth={2.2}
                color={SYS.pink}
                fill={rgba(SYS.pink, 0.15)}
              />
            )}
          </span>
          <span
            style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
          >
            <Caption size={13}>
              {isStart ? 'From' : 'To'} ·{' '}
              {isStart ? t('से', 'ಇಂದ') : t('तक', 'ವರೆಗೆ')}
            </Caption>
            <span
              style={{
                fontFamily: FONT.text,
                fontSize: 17,
                color: UI.label,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {pt.name}
            </span>
          </span>
        </span>
      </Row>
    );
  };

  const alternativesWarning =
    routesState.status === 'available'
      ? routesState.alternatives?.warning
      : undefined;

  return (
    <>
      <div ref={pageRef} style={{ display: 'contents' }}>
        <Page wash={SYS.blue}>
          <LargeTitle
            title="Routes"
            caption={t('साफ़ हवा वाले रास्ते', 'ಶುದ್ಧ ಗಾಳಿಯ ಮಾರ್ಗಗಳು')}
            trailing={
              !online ? (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 999,
                    background: '#fff',
                    fontFamily: FONT.text,
                    fontSize: 14,
                    fontWeight: 600,
                    color: TEXT.indigo,
                    marginBottom: 2,
                  }}
                >
                  <WifiOff size={14} strokeWidth={2.4} aria-hidden="true" />{' '}
                  Offline
                </span>
              ) : undefined
            }
          />

          <div style={{ position: 'relative' }}>
            <Group label="From and to">
              {endpoint('start')}
              {endpoint('end')}
            </Group>
            <div
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                marginTop: -22,
              }}
            >
              <IconButton
                label="Swap start and destination"
                onClick={swap}
                size={44}
              >
                <ArrowUpDown size={17} strokeWidth={2.2} color={TEXT.blue} />
              </IconButton>
            </div>
          </div>

          <RouteModeSwitch
            value={mode}
            onChange={(next) => {
              setMode(next);
              setSelectedId(null);
            }}
          />

          <div
            style={{
              position: 'relative',
              height: 250,
              marginTop: 12,
              borderRadius: 22,
              overflow: 'hidden',
              isolation: 'isolate',
            }}
          >
            <RouteMap
              routes={ranked}
              selectedRoute={selected?.id ?? ''}
              onSelectRoute={setSelectedId}
              onLocate={handleLocate}
              origin={toRoutePoint(origin)}
              destination={toRoutePoint(destination)}
              originLabel={origin.name}
              destinationLabel={destination.name}
              pickingMode={pickingOnMap !== null}
              onPick={handleMapPick}
            />
            <AnimatePresence>
              {pickingOnMap && (
                <motion.div
                  key="pick-cancel"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 16,
                    zIndex: 20,
                    display: 'flex',
                    alignItems: 'center',
                    height: 44,
                  }}
                >
                  <Button
                    small
                    variant="gray"
                    onClick={() => setPickingOnMap(null)}
                  >
                    Cancel {pickingLabel}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div aria-live="polite">
            {notice && (
              <div
                role="alert"
                key={notice.id}
                style={{
                  marginTop: 10,
                  padding: '10px 14px',
                  borderRadius: 14,
                  background: rgba(SYS.orange, 0.14),
                  color: TEXT.orange,
                  fontFamily: FONT.text,
                  fontSize: 14,
                  lineHeight: 1.4,
                }}
              >
                {notice.text}
              </div>
            )}
          </div>

          <Group
            header={t('सुझाए गए मार्ग', 'ಸೂಚಿತ ಮಾರ್ಗಗಳು')}
            role={routesState.status === 'available' ? 'radiogroup' : undefined}
            label="Suggested routes"
            footer={
              routesState.status === 'available' ? (
                <>
                  Ranked by mean PM2.5 along each road route, lowest first,
                  among the {ranked.length} returned. Labels compare only these
                  options. Unrated routes are listed last and never called
                  clean.
                  {alternativesWarning
                    ? ` ${alternativesWarning}`
                    : ''} Routes: {routesState.attribution}.
                </>
              ) : undefined
            }
          >
            {loading
              ? [
                  <RouteSkeletonRow key="s1" />,
                  <RouteSkeletonRow key="s2" />,
                  <RouteSkeletonRow key="s3" />,
                ]
              : failure
                ? [
                    <RouteStatusCard
                      key="status"
                      kind={failure.kind}
                      title={failure.title}
                      body={failure.body}
                      onRetry={
                        retryable ? () => setRetryPause(true) : undefined
                      }
                    />,
                  ]
                : ranked.length === 0
                  ? [
                      <RouteStatusCard
                        key="empty"
                        kind="empty"
                        title="No road route found"
                        body="No road route was returned between these places for this travel mode. Try a different mode or another place."
                      />,
                    ]
                  : ranked.map((route, i) => {
                      const Icon = ROLE_ICON[route.visualRole];
                      return (
                        <RouteOptionRow
                          key={route.id}
                          route={route}
                          routes={ranked}
                          index={i}
                          selected={route.id === selected?.id}
                          onSelect={() => setSelectedId(route.id)}
                          onKeyNav={(dir) => keyNav(route.id, dir)}
                          icon={
                            <Icon
                              size={18}
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          }
                        />
                      );
                    })}
          </Group>

          {selected && (
            <div style={{ marginTop: 20 }}>
              <div aria-live="polite">
                {sent ? (
                  <Button
                    variant="tinted"
                    hue="green"
                    icon={<Check size={19} strokeWidth={2.6} />}
                  >
                    Sent to Watch
                  </Button>
                ) : (
                  <Button
                    hue="blue"
                    onClick={sendToWatch}
                    icon={<Send size={17} strokeWidth={2.2} />}
                  >
                    Send to Watch ·{' '}
                    {Math.max(1, Math.round(selected.durationMinutes))} min
                  </Button>
                )}
              </div>
              <div style={{ padding: '8px 16px 0', textAlign: 'center' }}>
                {sendFailed ? (
                  <Caption color={TEXT.red}>
                    Could not save the route on this device. Check that browser
                    storage is allowed.
                  </Caption>
                ) : sent ? (
                  <Caption>
                    Saved on this device. It shows in the Vāyu watch view.
                  </Caption>
                ) : (
                  <Caption>
                    Shares this route with the Vāyu watch view on this device.
                  </Caption>
                )}
                {selected.pollution.pm25 === null && (
                  <div style={{ marginTop: 6 }}>
                    <Chip tone="slate">Sent as unrated</Chip>
                  </div>
                )}
              </div>
            </div>
          )}
        </Page>
      </div>

      <AnimatePresence>
        {pickerTarget && (
          <PlacePicker
            key="picker"
            target={pickerTarget}
            current={pickerTarget === 'start' ? origin : destination}
            places={places}
            onSelect={handlePickerSelect}
            onPickOnMap={handlePickOnMap}
            onClose={() => setPickerTarget(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
