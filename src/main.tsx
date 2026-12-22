import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './styles/index.css';
import { startPwa } from './pwa';
import { migrateStorageKeys } from './app/lib/migrateStorage';

// Dev-only UI annotation toolbar (agentation.com). Lazy so it never reaches the production bundle.
// Not on touch screens: its fixed toolbar is what mobile Safari samples for its bars, so on a phone it freezes the status bar colour.
const Agentation =
  import.meta.env.DEV && !window.matchMedia('(pointer: coarse)').matches
    ? lazy(() => import('agentation').then((m) => ({ default: m.Agentation })))
    : null;

// The server marks the owner's page (functions/admin) and nothing here knows its address. It loads apart from the app, so visitors never download it.
const isAdmin =
  document.querySelector('meta[name="vayu-page"]')?.getAttribute('content') ===
  'controls';
const Admin = lazy(() => import('./admin/Admin'));

// Before the first render: the shell reads the onboarding key right away.
migrateStorageKeys();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    ) : (
      <App />
    )}
    {Agentation && (
      <Suspense fallback={null}>
        <Agentation endpoint="http://localhost:4747" />
      </Suspense>
    )}
  </StrictMode>,
);

startPwa();
