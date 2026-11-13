import { lazy, Suspense, useEffect, useRef } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { PlacesProvider } from './context/PlacesContext';
import { PhoneStage } from './mobile/PhoneStage';
import { useView } from './route';

const WatchPage = lazy(() =>
  import('./watch/WatchPage').then((m) => ({ default: m.WatchPage })),
);

function Stage() {
  const view = useView();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
  }, [view]);

  return (
    <main
      ref={main}
      tabIndex={-1}
      aria-label={view === 'watch' ? 'Watch companion' : 'Vāyu'}
      style={{ outline: 'none' }}
    >
      {view === 'watch' ? (
        <Suspense fallback={null}>
          <WatchPage />
        </Suspense>
      ) : (
        <PhoneStage />
      )}
    </main>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <PlacesProvider>
        <Stage />
      </PlacesProvider>
    </LanguageProvider>
  );
}
