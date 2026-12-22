/** Which basemap the route map shows: CARTO first, OpenFreeMap when CARTO runs out or fails, or whichever the owner forces. Moves once per session and never back. */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { RequestTransformFunction } from 'maplibre-gl';
import { DEFAULT_SETTINGS, publicConfig } from '../../shared/control';
import {
  CREDITS,
  STYLES,
  STYLE_TIMEOUT_MS,
  chooseProvider,
  isCartoStyleUrl,
  judgeCarto,
  parseRemembered,
  rememberedFor,
  withCartoKey,
  type Failure,
  type Provider,
  type Signal,
} from '../lib/basemap';
import { getConfig, peekConfig } from '../lib/config';

const REMEMBER_KEY = 'vayu.basemap';

function readRemembered() {
  try {
    const raw = window.localStorage.getItem(REMEMBER_KEY);
    return raw ? parseRemembered(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function remember(failure: Failure) {
  try {
    window.localStorage.setItem(
      REMEMBER_KEY,
      JSON.stringify(rememberedFor(failure, Date.now())),
    );
  } catch {
    /* storage may be blocked; the session still switches */
  }
}

const initialConfig = () => peekConfig() ?? publicConfig(DEFAULT_SETTINGS);

function predict(): Provider {
  return chooseProvider({
    setting: initialConfig().map.provider,
    remembered: readRemembered(),
    fellBack: false,
    now: Date.now(),
  });
}

// What the map on screen uses, so the credit line outside the map can name it.
let shown: Provider | null = null;
const listeners = new Set<() => void>();
function publish(next: Provider) {
  if (shown === next) return;
  shown = next;
  listeners.forEach((l) => l());
}

/** The provider to credit: the live map's, or the one a new map would start on. */
export function useBasemapProvider(): Provider {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => shown ?? predict(),
  );
}

/** The credit text for the basemap in use. */
export const useBasemapCredit = () => CREDITS[useBasemapProvider()];

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);

/** Reads what MapLibre's error event carries (an AJAXError has `status` and `url`; tile errors carry `tile`). */
export function signalOf(
  event: { error?: unknown } & Record<string, unknown>,
): Signal | null {
  const err = (event.error ?? {}) as Record<string, unknown>;
  const url = typeof err.url === 'string' ? err.url : undefined;
  const status = num(err.status);
  if (!url) return null;
  if (isCartoStyleUrl(url)) return { kind: 'style-failed', status };
  return {
    kind: 'request-failed',
    url,
    status,
    isTile: event.tile !== undefined,
  };
}

export function useBasemap() {
  const [config, setConfig] = useState(initialConfig);
  const [fellBack, setFellBack] = useState(false);
  const [remembered] = useState(readRemembered);

  useEffect(() => {
    let live = true;
    void getConfig().then((c) => live && setConfig(c));
    return () => {
      live = false;
    };
  }, []);

  const provider = chooseProvider({
    setting: config.map.provider,
    remembered,
    fellBack,
    now: Date.now(),
  });
  useEffect(() => publish(provider), [provider]);

  const keyRef = useRef(config.map.cartoKey);
  keyRef.current = config.map.cartoKey;
  const providerRef = useRef(provider);
  providerRef.current = provider;
  const tileFails = useRef<number[]>([]);
  const styleLoaded = useRef(false);

  const fail = useCallback((failure: Failure) => {
    if (providerRef.current !== 'carto') return; // OpenFreeMap failing never loops back
    remember(failure);
    providerRef.current = 'openfreemap';
    setFellBack(true);
  }, []);

  const report = useCallback(
    (signal: Signal) => {
      if (providerRef.current !== 'carto') return;
      const now = Date.now();
      const failure = judgeCarto(
        signal,
        tileFails.current,
        now,
        navigator.onLine,
      );
      if (failure) fail(failure);
      else if (signal.kind === 'request-failed' && signal.isTile)
        tileFails.current = [...tileFails.current, now].slice(-10);
    },
    [fail],
  );

  // A CARTO style that has not loaded in time counts as failed.
  useEffect(() => {
    if (provider !== 'carto') return;
    styleLoaded.current = false;
    const timer = window.setTimeout(() => {
      if (!styleLoaded.current) report({ kind: 'style-timeout' });
    }, STYLE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [provider, report]);

  const styles = useMemo(() => STYLES[provider], [provider]);

  /** Pass to the map: errors and style loads feed the decision. */
  const onMapError = useCallback(
    (event: { error?: unknown } & Record<string, unknown>) => {
      const s = signalOf(event);
      if (s) report(s);
    },
    [report],
  );
  const onStyleLoad = useCallback(() => {
    styleLoaded.current = true;
  }, []);

  // Read at request time, so a key that arrives after the map opens still counts.
  const transformRequest = useCallback<RequestTransformFunction>((url) => {
    const next = withCartoKey(url, keyRef.current);
    return next === url ? undefined : { url: next };
  }, []);

  return { provider, styles, onMapError, onStyleLoad, transformRequest };
}
