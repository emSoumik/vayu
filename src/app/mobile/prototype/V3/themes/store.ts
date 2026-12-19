/** The home theme in use: the saved choice (prefs.homeTheme), unless the picker is previewing another one.
 * The preview is a tiny external store (not React state) so the sky, Today, the onboarding tone and the picker all read one value without a provider. */
import { useSyncExternalStore } from 'react';
import { HOME_THEMES, usePrefs, type HomeTheme } from '../../../../hooks/usePrefs';

export { HOME_THEMES, type HomeTheme };

let preview: HomeTheme | null = null;
const listeners = new Set<() => void>();

export const getThemePreview = (): HomeTheme | null => preview;

/** Show `next` everywhere without saving it; null ends the preview. */
export function setThemePreview(next: HomeTheme | null) {
  if (next === preview) return;
  preview = next;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The theme being previewed, or null when the picker is closed. */
export const useThemePreview = (): HomeTheme | null => useSyncExternalStore(subscribe, getThemePreview, () => null);

/** What to paint: the preview while the picker is open, otherwise the saved theme (calm by default). */
export function useHomeTheme(): HomeTheme {
  const { prefs } = usePrefs();
  const previewing = useThemePreview();
  return previewing ?? prefs.homeTheme;
}
