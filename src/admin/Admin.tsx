/** The owner's live controls, at the private address functions/admin serves. English only, since one person uses it. Loaded apart from the app, so visitors never download it. */
import { useCallback, useEffect, useState } from 'react';
import type { AdminAuthState, AdminState } from '../shared/control';
import { COLORS, SP, TYPE, displayStyle } from '../app/mobile/theme';
import { SignedOutError, admin } from './api';
import { Login } from './Login';
import { Panel } from './Panel';
import { Button, text } from './parts';

type View =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'login'; auth: AdminAuthState }
  | { kind: 'panel'; state: AdminState };

export default function Admin() {
  const [view, setView] = useState<View>({ kind: 'loading' });

  const load = useCallback(async () => {
    try {
      const { auth } = await admin.session();
      setView(
        auth === 'ok'
          ? { kind: 'panel', state: await admin.state() }
          : { kind: 'login', auth },
      );
    } catch (cause) {
      setView(
        cause instanceof SignedOutError
          ? { kind: 'login', auth: 'signed-out' }
          : {
              kind: 'error',
              message:
                cause instanceof Error ? cause.message : 'Try again shortly.',
            },
      );
    }
  }, []);
  const signedOut = useCallback(
    () => setView({ kind: 'login', auth: 'signed-out' }),
    [],
  );

  useEffect(() => {
    document.title = 'Vayu controls';
    // The page is white to the edges, unlike the app's ground.
    for (const edge of ['top', 'bottom'])
      document.documentElement.style.setProperty(
        `--edge-${edge}-background`,
        '#ffffff',
      );
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', '#FFFFFF');
    void load();
  }, [load]);

  return (
    <main
      style={{
        minHeight: '100dvh',
        background: COLORS.white,
        paddingTop: 'env(safe-area-inset-top)',
      }}
    >
      <div
        style={{ maxWidth: 520, margin: '0 auto', padding: `0 ${SP.page}px` }}
      >
        {view.kind === 'login' && (
          <Login auth={view.auth} onSignedIn={() => void load()} />
        )}
        {view.kind === 'panel' && (
          <Panel initial={view.state} onSignedOut={signedOut} />
        )}
        {view.kind === 'error' && (
          <div style={{ paddingTop: '22dvh' }}>
            <h1 style={{ ...displayStyle('en', TYPE.title), margin: 0 }}>
              Controls did not load
            </h1>
            <p style={{ ...text(), color: COLORS.ink2 }}>{view.message}</p>
            <Button onClick={() => void load()}>Try again</Button>
          </div>
        )}
      </div>
    </main>
  );
}
