/** Asks each outside service for something small and says whether it answered. Runs only when asked, since every check is a real call. */
import { useState } from 'react';
import type { CheckResult, CheckTarget } from '../shared/control';
import { COLORS } from '../app/mobile/theme';
import { SignedOutError, admin } from './api';
import { Button, Row, Section, TONE, quiet } from './parts';

const SERVICES: readonly { target: CheckTarget; name: string; job: string }[] =
  [
    {
      target: 'openrouteservice',
      name: 'OpenRouteService',
      job: 'Main router. Uses one call.',
    },
    { target: 'valhalla', name: 'Valhalla', job: 'Backup router' },
    {
      target: 'openmeteo',
      name: 'Open-Meteo',
      job: 'Air estimates and forecast',
    },
    { target: 'datagov', name: 'data.gov.in', job: 'CPCB station readings' },
    { target: 'carto', name: 'CARTO', job: 'Main map' },
    { target: 'openfreemap', name: 'OpenFreeMap', job: 'Backup map' },
  ];

export function Checks({ onSignedOut }: { onSignedOut: () => void }) {
  const [results, setResults] = useState<
    Partial<Record<CheckTarget, CheckResult>>
  >({});
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setResults({});
    await Promise.all(
      SERVICES.map(async ({ target }) => {
        try {
          const result = await admin.check(target);
          setResults((all) => ({ ...all, [target]: result }));
        } catch (cause) {
          if (cause instanceof SignedOutError) return onSignedOut();
          const detail = cause instanceof Error ? cause.message : 'No answer.';
          setResults((all) => ({
            ...all,
            [target]: { target, ok: false, ms: 0, detail },
          }));
        }
      }),
    );
    setRunning(false);
  };

  return (
    <Section title="Services">
      {SERVICES.map(({ target, name, job }) => {
        const result = results[target];
        return (
          <Row
            key={target}
            label={name}
            note={result && !result.ok ? result.detail : job}
            control={
              <span
                role="status"
                style={{
                  ...quiet,
                  fontWeight: result ? 600 : 400,
                  color: result
                    ? result.ok
                      ? TONE.good
                      : TONE.watch
                    : COLORS.ink3,
                }}
              >
                {result
                  ? result.ok
                    ? `Working, ${result.ms} ms`
                    : 'Not working'
                  : running
                    ? 'Checking…'
                    : ''}
              </span>
            }
          />
        );
      })}
      <Button busy={running} onClick={run} style={{ marginTop: 8 }}>
        {running ? 'Checking…' : 'Check all services'}
      </Button>
    </Section>
  );
}
