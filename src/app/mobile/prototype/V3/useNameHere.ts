/** Names the active GPS place after its nearest locality when it was saved before naming existed (or while offline). Silent on failure; one try per place per session. */
import { useEffect } from 'react';
import { usePlaces } from '../../../context/PlacesContext';
import { useI18n } from '../../../i18n/useI18n';
import { NAMING_V, needsNaming } from '../../../lib/geo/gpsPlace';
import { reverseLocality } from '../../../lib/geo/places';

const tried = new Set<string>();
/** Test hook. */
export const resetNameHere = () => tried.clear();

export function useNameHere(): void {
  const { activePlace, updatePlace } = usePlaces();
  const { lang } = useI18n();
  const { id, latitude, longitude } = activePlace;
  const wants = needsNaming(activePlace);
  useEffect(() => {
    if (!wants || tried.has(id)) return;
    tried.add(id);
    let cancelled = false;
    void reverseLocality(latitude, longitude, { lang, timeoutMs: 4000 })
      .then((here) => {
        if (cancelled) return;
        if (!here?.name) {
          // Allow a later visit or refresh to retry after a transient offline/timeout error.
          tried.delete(id);
          return;
        }
        updatePlace(id, { name: here.name, area: here.area ? `${here.name}, ${here.area}` : here.name, fromGps: true, namedV: NAMING_V });
      })
      .catch(() => {
        if (!cancelled) tried.delete(id);
      });
    return () => {
      cancelled = true;
      // React strict mode re-runs the effect: let the second run try again.
      tried.delete(id);
    };
  }, [wants, id, latitude, longitude, lang, updatePlace]);
}
