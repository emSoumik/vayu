/// <reference types="vite-plugin-pwa/client" />
/**
 * The installed app's updates. The service worker takes over as soon as a new version is ready (registerType autoUpdate) and the page
 * reloads into it. Left alone, an app that lives in the background only looked for one at a cold start, so a phone could sit a version
 * or two behind; checking each time it comes back to the foreground lands the update at the moment the person returns, not mid-read.
 */
import { registerSW } from 'virtual:pwa-register';

export function startPwa() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine)
          void reg.update().catch(() => {});
      });
    },
  });
}
