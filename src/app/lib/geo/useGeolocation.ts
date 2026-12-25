import { useCallback, useEffect, useRef, useState } from 'react';
import { currentPosition } from './position';

/** 'outside' is no longer produced (places work worldwide); it stays in the union so older callers still compile. */
export type GeolocationStatus =
  | 'idle'
  | 'locating'
  | 'denied'
  | 'insecure'
  | 'unavailable'
  | 'ok'
  | 'outside';

export interface Coords {
  latitude: number;
  longitude: number;
  /** Radius in metres the device is sure about, when it says. */
  accuracy?: number;
}

/** True when geolocation is blocked because the page is served over plain HTTP (not HTTPS/localhost). */
export function isGeolocationInsecure(
  error?: { code?: number; message?: string } | null,
): boolean {
  if (typeof window !== 'undefined' && window.isSecureContext === false)
    return true;
  return error?.code === 1 && /secure origin/i.test(error.message ?? '');
}

export function useGeolocation(): {
  status: GeolocationStatus;
  locate: () => Promise<Coords | null>;
} {
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const locate = useCallback((): Promise<Coords | null> => {
    if (isGeolocationInsecure()) {
      setStatus('insecure');
      return Promise.resolve(null);
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      return Promise.resolve(null);
    }
    setStatus('locating');
    return currentPosition().then((result) => {
      if (result.ok) {
        if (mountedRef.current) setStatus('ok');
        return result.fix;
      }
      if (mountedRef.current) {
        if (isGeolocationInsecure(result.error)) setStatus('insecure');
        else setStatus(result.error?.code === 1 ? 'denied' : 'unavailable');
      }
      return null;
    });
  }, []);

  return { status, locate };
}
