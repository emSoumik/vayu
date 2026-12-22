/** Sign-in, or what is still missing before anyone can sign in. */
import { useState, type FormEvent } from 'react';
import type { AdminAuthState } from '../shared/control';
import { COLORS, SP, TYPE, displayStyle } from '../app/mobile/theme';
import { admin } from './api';
import { Button, quiet, text } from './parts';

const SETUP: Partial<
  Record<AdminAuthState, { body: string; command: string }>
> = {
  'no-password': {
    body: 'Set an admin password of at least 16 characters, then deploy once. Run this in the project folder and type the password when it asks:',
    command: 'npx wrangler pages secret put ADMIN_PASSWORD --project-name vayu',
  },
  'no-database': {
    body: 'The control database is not set up yet. Until it is, Vayu runs on its safe defaults. Run this in the project folder:',
    command: 'npx wrangler d1 migrations apply vayu-control --remote',
  },
};

export function Login({
  auth,
  onSignedIn,
}: {
  auth: AdminAuthState;
  onSignedIn: () => void;
}) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setup = SETUP[auth];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await admin.login(password);
      onSignedIn();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'That did not work. Try again.',
      );
      setPassword('');
      setBusy(false);
    }
  };

  return (
    <div style={{ paddingTop: 'max(96px, 22dvh)' }}>
      <img
        src="/icons/gust-192.png"
        width={56}
        height={56}
        alt=""
        style={{ borderRadius: 13, display: 'block' }}
      />
      <h1
        style={{
          ...displayStyle('en', TYPE.title),
          margin: `${SP.xl}px 0 ${SP.sm}px`,
        }}
      >
        Vayu controls
      </h1>
      {setup ? (
        <>
          <p style={{ ...text(), color: COLORS.ink2, margin: 0 }}>
            {setup.body}
          </p>
          <code
            style={{
              display: 'block',
              marginTop: SP.lg,
              padding: SP.lg,
              borderRadius: 12,
              background: 'rgba(16,22,43,0.05)',
              fontSize: 13,
              lineHeight: 1.6,
              overflowWrap: 'anywhere',
              userSelect: 'all',
            }}
          >
            {setup.command}
          </code>
        </>
      ) : (
        <form onSubmit={submit}>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value="vayu-admin"
            readOnly
            hidden
          />
          <label
            htmlFor="admin-password"
            style={{
              ...text(),
              display: 'block',
              color: COLORS.ink2,
              marginBottom: SP.lg,
            }}
          >
            Enter the admin password.
          </label>
          <input
            id="admin-password"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? 'admin-error' : undefined}
            className="app-focus"
            style={{
              width: '100%',
              height: 52,
              boxSizing: 'border-box',
              padding: '0 16px',
              border: `1px solid ${error ? '#C2362B' : 'rgba(16,22,43,0.2)'}`,
              borderRadius: 12,
              background: '#fff',
              ...text(17),
            }}
          />
          <p
            id="admin-error"
            role="alert"
            style={{
              ...quiet,
              color: '#B3261E',
              minHeight: 20,
              margin: `${SP.sm}px 0`,
            }}
          >
            {error}
          </p>
          <Button
            type="submit"
            kind="solid"
            busy={busy}
            style={{ width: '100%', minHeight: 52 }}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      )}
    </div>
  );
}
