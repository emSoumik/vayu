/** The controls, in the order they matter on a phone at an event: is it all right, lift the limits, routes, stations, map, then the workshop below. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  LIMITS,
  isOpenHouse,
  parseSettings,
  type AdminState,
  type MapProvider,
} from '../shared/control';
import { COLORS, DUR, EASE, SP, TYPE, displayStyle } from '../app/mobile/theme';
import { SignedOutError, admin, type SettingsPatch } from './api';
import { Checks } from './Checks';
import {
  Button,
  Choice,
  Meter,
  Section,
  StepperRow,
  SwitchRow,
  TONE,
  quiet,
  text,
} from './parts';
import {
  clock,
  headline,
  nextReset,
  openHouseLine,
  today,
  when,
} from './words';

const POLL_MS = 20_000;
const HOUR = 3_600_000;
const MAPS: readonly { value: MapProvider; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'carto', label: 'CARTO' },
  { value: 'openfreemap', label: 'OpenFreeMap' },
];
const MAP_NOTE: Record<MapProvider, string> = {
  auto: 'CARTO first. If it fails or its free quota runs out, each phone moves to OpenFreeMap by itself.',
  carto: 'CARTO only, with OpenFreeMap if CARTO will not load.',
  openfreemap: 'OpenFreeMap only. It needs no key and has no quota.',
};
type OpenFor = 'hour' | 'day' | 'on';
const OPEN_FOR: readonly { value: OpenFor; label: string }[] = [
  { value: 'hour', label: '1 hour' },
  { value: 'day', label: '1 day' },
  { value: 'on', label: 'Until I stop' },
];

export function Panel({
  initial,
  onSignedOut,
}: {
  initial: AdminState;
  onSignedOut: () => void;
}) {
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const reduce = useReducedMotion();
  /** Saves in flight. A poll that started before a save must not undo it on screen. */
  const saves = useRef({ pending: 0, seq: 0 });
  const queue = useRef<Promise<void>>(Promise.resolve());

  const fail = useCallback(
    (cause: unknown) => {
      if (cause instanceof SignedOutError) onSignedOut();
      else
        setError(cause instanceof Error ? cause.message : 'That did not work.');
    },
    [onSignedOut],
  );

  const reload = useCallback(async () => {
    const { seq } = saves.current;
    try {
      const next = await admin.state();
      if (!saves.current.pending && seq === saves.current.seq) setState(next);
    } catch (cause) {
      if (cause instanceof SignedOutError) onSignedOut();
    }
  }, [onSignedOut]);

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) void reload();
    };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [reload]);

  /** Shows the change at once, saves in order, and goes back to the server's truth if a save fails. */
  const save = (patch: SettingsPatch) => {
    setError(null);
    saves.current.pending += 1;
    saves.current.seq += 1;
    setState((s) => ({ ...s, settings: parseSettings(patch, s.settings) }));
    queue.current = queue.current.then(async () => {
      let next: AdminState | null = null;
      try {
        next = await admin.save(patch);
      } catch (cause) {
        fail(cause);
      }
      saves.current.pending -= 1;
      if (saves.current.pending) return;
      if (next) setState(next);
      else void reload();
    });
  };

  const { settings, stations } = state;
  const now = Date.parse(state.now);
  const head = headline(state);
  const open = isOpenHouse(settings, Date.now());
  const used = today(state, 'ors');
  const refused = today(state, 'limited');

  const openFor = (choice: OpenFor) =>
    save({
      openHouse:
        choice === 'on'
          ? 'on'
          : new Date(
              Date.now() + (choice === 'hour' ? HOUR : 24 * HOUR),
            ).toISOString(),
    });

  return (
    <>
      <header style={{ padding: `${SP.xxl}px 0 ${SP.xl}px` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              borderRadius: 10,
              flexShrink: 0,
              background: TONE[head.tone],
            }}
          />
          <h1 style={{ ...displayStyle('en', TYPE.title), margin: 0 }}>
            {head.title}
          </h1>
        </div>
        <p style={{ ...text(), color: COLORS.ink2, margin: `${SP.sm}px 0 0` }}>
          {head.body}
        </p>
        <AnimatePresence initial={false}>
          {error && (
            <motion.p
              role="alert"
              initial={reduce ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DUR.swapIn, ease: EASE }}
              style={{ ...text(), color: '#B3261E', margin: `${SP.md}px 0 0` }}
            >
              {error} Nothing was changed.
            </motion.p>
          )}
        </AnimatePresence>
      </header>

      <Section title="Open house">
        <p style={{ ...text(), color: COLORS.ink2, margin: `0 0 ${SP.lg}px` }}>
          {openHouseLine(settings, Date.now())}
        </p>
        {open ? (
          <Button
            kind="solid"
            style={{ width: '100%', minHeight: 48 }}
            onClick={() => save({ openHouse: null })}
          >
            End open house
          </Button>
        ) : (
          <Choice
            label="Lift the limits for"
            options={OPEN_FOR}
            value={null}
            onChange={openFor}
          />
        )}
      </Section>

      <Section
        title="Routes"
        aside={`Starts again at ${clock(nextReset(now))}`}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: SP.sm,
            margin: `${SP.sm}px 0 ${SP.md}px`,
          }}
        >
          <span style={displayStyle('en', TYPE.numL)}>
            {used.toLocaleString()}
          </span>
          <span style={{ ...text(), color: COLORS.ink2 }}>
            of {settings.routes.dailyCap.toLocaleString()} main router calls
            today
          </span>
        </div>
        <Meter
          used={used}
          of={settings.routes.dailyCap}
          label="Main router calls used today"
        />
        <p style={{ ...quiet, margin: `${SP.md}px 0 ${SP.sm}px` }}>
          Also today: {today(state, 'cached').toLocaleString()} from the cache,{' '}
          {today(state, 'backup').toLocaleString()} from the backup router,{' '}
          {refused.toLocaleString()} stopped by a personal limit.
        </p>
        <SwitchRow
          label="Routes"
          note="Off shows a short note in the app."
          on={settings.routes.enabled}
          onChange={(enabled) => save({ routes: { enabled } })}
        />
        <Button kind="plain" onClick={() => setLimitsOpen((isOpen) => !isOpen)}>
          {limitsOpen ? 'Hide limits' : 'Change limits'}
        </Button>
        <AnimatePresence initial={false}>
          {limitsOpen && (
            <motion.div
              initial={reduce ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: DUR.section, ease: EASE }}
              style={{ overflow: 'hidden' }}
            >
              <StepperRow
                label="Calls a day"
                note="The free plan allows 2,000. After this, the backup answers."
                value={settings.routes.dailyCap}
                {...LIMITS.dailyCap}
                step={100}
                onSave={(dailyCap) => save({ routes: { dailyCap } })}
              />
              <StepperRow
                label="Calls a minute"
                note="The free plan allows 40."
                value={settings.routes.minuteCap}
                {...LIMITS.minuteCap}
                step={5}
                onSave={(minuteCap) => save({ routes: { minuteCap } })}
              />
              <StepperRow
                label="Per person, a minute"
                value={settings.routes.personPerMinute}
                {...LIMITS.personPerMinute}
                step={1}
                onSave={(personPerMinute) =>
                  save({ routes: { personPerMinute } })
                }
              />
              <StepperRow
                label="Per person, a day"
                value={settings.routes.personPerDay}
                {...LIMITS.personPerDay}
                step={10}
                onSave={(personPerDay) => save({ routes: { personPerDay } })}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Section>

      <Section
        title="Station readings"
        aside={
          stations.fetchedAt
            ? `${stations.count} stations, ${when(stations.fetchedAt, now)}`
            : undefined
        }
      >
        {!stations.hasKey && (
          <p style={{ ...text(), color: COLORS.ink2, margin: 0 }}>
            Waiting for the data.gov.in key. Today shows the estimate until
            then.
          </p>
        )}
        {stations.hasKey && stations.lastError && (
          <p style={{ ...text(), color: TONE.watch, margin: 0 }}>
            {stations.lastError}
          </p>
        )}
        <SwitchRow
          label="Show stations"
          on={settings.stations.enabled}
          onChange={(enabled) => save({ stations: { enabled } })}
        />
        <SwitchRow
          label="Station leads on Today"
          note="Off keeps the estimate as the main number, with the station beside it."
          on={settings.stations.lead}
          onChange={(lead) => save({ stations: { lead } })}
        />
        <StepperRow
          label="Reach in km"
          note="How far away a station can be."
          value={settings.stations.radiusKm}
          {...LIMITS.radiusKm}
          step={1}
          onSave={(radiusKm) => save({ stations: { radiusKm } })}
        />
        {stations.hasKey && (
          <Button
            busy={refreshing}
            style={{ marginTop: SP.sm }}
            onClick={async () => {
              setRefreshing(true);
              setError(null);
              try {
                const result = await admin.refreshStations();
                if (!result.ok)
                  setError(result.error ?? 'Stations did not refresh.');
              } catch (cause) {
                fail(cause);
              }
              await reload();
              setRefreshing(false);
            }}
          >
            {refreshing ? 'Fetching…' : 'Fetch now'}
          </Button>
        )}
      </Section>

      <Section title="Map">
        <Choice
          label="Map provider"
          options={MAPS}
          value={settings.map.provider}
          onChange={(provider) => save({ map: { provider } })}
        />
        <p style={{ ...quiet, margin: `${SP.md}px 0 ${SP.lg}px` }}>
          {MAP_NOTE[settings.map.provider]}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (keyDraft !== null) save({ map: { cartoKey: keyDraft } });
            setKeyDraft(null);
          }}
        >
          <label
            htmlFor="carto-key"
            style={{ ...text(), fontWeight: 500, display: 'block' }}
          >
            CARTO key
          </label>
          <p style={{ ...quiet, margin: `0 0 ${SP.sm}px` }}>
            Optional for now. Visitors&apos; browsers can see it, so limit it to
            your website in CARTO.
          </p>
          <div style={{ display: 'flex', gap: SP.sm }}>
            <input
              id="carto-key"
              value={keyDraft ?? settings.map.cartoKey}
              onChange={(e) => setKeyDraft(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="No key yet"
              className="app-focus"
              style={{
                flex: 1,
                minWidth: 0,
                height: 44,
                padding: '0 12px',
                border: '1px solid rgba(16,22,43,0.2)',
                borderRadius: 12,
                background: '#fff',
                ...text(16),
              }}
            />
            {keyDraft !== null && keyDraft !== settings.map.cartoKey && (
              <Button type="submit" kind="solid">
                Save
              </Button>
            )}
          </div>
        </form>
      </Section>

      <Checks onSignedOut={onSignedOut} />

      <Section title="Recent changes">
        {state.log.length === 0 ? (
          <p style={{ ...text(), color: COLORS.ink2, margin: 0 }}>
            Nothing changed yet. Vayu is on its defaults.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {state.log.map((entry) => (
              <li
                key={`${entry.at}${entry.what}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: SP.lg,
                  padding: `${SP.sm}px 0`,
                }}
              >
                <span style={{ ...text(), minWidth: 0 }}>{entry.what}</span>
                <span style={{ ...quiet, flexShrink: 0 }}>
                  {when(entry.at, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <footer
        style={{
          padding: `${SP.xl}px 0 max(${SP.xxl}px, env(safe-area-inset-bottom))`,
          borderTop: `1px solid ${COLORS.hairline}`,
        }}
      >
        <div style={{ display: 'flex', gap: SP.sm, flexWrap: 'wrap' }}>
          <Button
            onClick={() => {
              admin.logout().then(onSignedOut, fail);
            }}
          >
            Sign out
          </Button>
          <Button
            onClick={() => {
              admin.logoutAll().then(onSignedOut, fail);
            }}
          >
            Sign out everywhere
          </Button>
        </div>
        <p style={{ ...quiet, margin: `${SP.lg}px 0 0` }}>
          {state.build.commit
            ? `Version ${state.build.commit.slice(0, 7)}${state.build.branch ? ` on ${state.build.branch}` : ''}. `
            : ''}
          Changes reach visitors within about a minute.
        </p>
      </footer>
    </>
  );
}
