import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  Circle,
  CircleHelp,
  Leaf,
  MapPin,
  Navigation2,
  Route as RouteIcon,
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
import { useRoutePlanner } from '../../hooks/useRoutePlanner';
import type { RouteOption } from '../../lib/routes';
import { usePlaces } from '../../context/PlacesContext';
import type { LocationPoint } from '../../data/navigation';
import { toRoutePoint } from '../lib/routes-view';

type PickTarget = 'start' | 'end';

const ROLE_ICON: Record<RouteOption['visualRole'], typeof Leaf> = {
  cleanest: Leaf,
  fastest: Zap,
  direct: Navigation2,
  standard: RouteIcon,
  unrated: CircleHelp,
};

export function RoutesScreen() {
  const { t } = useT();
  const { places } = usePlaces();

  const [pickerTarget, setPickerTarget] = useState<PickTarget | null>(null);
  const [pickingOnMap, setPickingOnMap] = useState<PickTarget | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pageRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) el.inert = pickerTarget !== null;
  }, [pickerTarget]);

  const {
    origin,
    destination,
    setOrigin,
    setDestination,
    swap,
    mode,
    setMode,
    state,
    routes: ranked,
    selected,
    select,
    failure,
    retry,
    notice,
    clearNotice,
    pinPoint,
    locate: handleLocate,
    online,
    attribution,
    alternativesWarning,
  } = useRoutePlanner({
    paused: pickerTarget !== null || pickingOnMap !== null,
  });

  const handlePickerSelect = useCallback(
    (loc: LocationPoint) => {
      if (pickerTarget === 'start') setOrigin(loc);
      else setDestination(loc);
      setPickerTarget(null);
    },
    [pickerTarget, setOrigin, setDestination],
  );
  const handlePickOnMap = useCallback(() => {
    setPickingOnMap(pickerTarget);
    setPickerTarget(null);
    clearNotice();
  }, [pickerTarget, clearNotice]);
  const handleMapPick = useCallback(
    (lat: number, lng: number) => {
      if (pickingOnMap && pinPoint(pickingOnMap, lat, lng))
        setPickingOnMap(null);
    },
    [pickingOnMap, pinPoint],
  );

  const keyNav = (fromId: string, direction: 1 | -1) => {
    const index = ranked.findIndex((r) => r.id === fromId);
    const next = ranked[(index + direction + ranked.length) % ranked.length];
    if (!next) return;
    select(next.id);
    requestAnimationFrame(() =>
      pageRef.current
        ?.querySelector<HTMLElement>(
          `[data-route-row="${CSS.escape(next.id)}"]`,
        )
        ?.focus(),
    );
  };

  const pickingLabel = pickingOnMap === 'start' ? 'start' : 'destination';
  const loading = state === 'loading';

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

          <RouteModeSwitch value={mode} onChange={setMode} />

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
              onSelectRoute={select}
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
            role={state === 'available' ? 'radiogroup' : undefined}
            label="Suggested routes"
            footer={
              state === 'available' ? (
                <>
                  Ranked by mean PM2.5 along each road route, lowest first,
                  among the {ranked.length} returned. Labels compare only these
                  options. Unrated routes are listed last and never called
                  clean.
                  {alternativesWarning
                    ? ` ${alternativesWarning}`
                    : ''} Routes: {attribution}.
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
                      kind={failure.cardKind}
                      title={failure.title}
                      body={failure.message}
                      onRetry={failure.retryable ? retry : undefined}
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
                          onSelect={() => select(route.id)}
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
