import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreshnessLine, type Fresh } from './Freshness';
import { useSteady } from './useSteady';

const fresh: Fresh = {
  kind: 'modelled',
  fetchedAt: new Date().toISOString(),
  readingAt: new Date().toISOString(),
  source: 'Open-Meteo modelled air data',
  locationLabel: 'Home',
};

function Probe({
  on,
  delay,
  hold,
}: {
  on: boolean;
  delay?: number;
  hold?: number;
}) {
  return (
    <span data-testid="probe">
      {useSteady(on, delay, hold) ? 'shown' : 'hidden'}
    </span>
  );
}
const read = () => screen.getByTestId('probe').textContent;

describe('useSteady', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  const clock = () =>
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  const tick = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  it('never shows for something that is over before the delay', () => {
    clock();
    const { rerender } = render(<Probe on delay={200} hold={700} />);
    tick(150);
    rerender(<Probe on={false} delay={200} hold={700} />);
    tick(2000);
    expect(read()).toBe('hidden');
  });

  it('shows once it has lasted the delay, and stays for the hold even if it ends at once', () => {
    clock();
    const { rerender } = render(<Probe on delay={200} hold={700} />);
    expect(read()).toBe('hidden');
    tick(210);
    expect(read()).toBe('shown');
    rerender(<Probe on={false} delay={200} hold={700} />);
    tick(600);
    expect(read()).toBe('shown');
    tick(150);
    expect(read()).toBe('hidden');
  });

  it('goes as soon as it ends when it has already been shown for the hold', () => {
    clock();
    const { rerender } = render(<Probe on delay={100} hold={300} />);
    tick(1000);
    expect(read()).toBe('shown');
    rerender(<Probe on={false} delay={100} hold={300} />);
    tick(5);
    expect(read()).toBe('hidden');
  });

  it('stays shown when it starts again before the hold is over', () => {
    clock();
    const { rerender } = render(<Probe on delay={100} hold={500} />);
    tick(120);
    rerender(<Probe on={false} delay={100} hold={500} />);
    tick(200);
    rerender(<Probe on delay={100} hold={500} />);
    tick(2000);
    expect(read()).toBe('shown');
  });
});

describe('FreshnessLine', () => {
  afterEach(cleanup);

  it('tells how old the reading is, with the chevron and the way in to the sheet', () => {
    render(<FreshnessLine fresh={fresh} onOpen={() => {}} />);
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent(/Updated/);
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('says it is updating when a refresh lasts, and says so in the label too', async () => {
    render(<FreshnessLine fresh={fresh} onOpen={() => {}} refreshing />);
    await waitFor(
      () =>
        expect(screen.getByRole('button').getAttribute('aria-label')).toMatch(
          /^Updating…/,
        ),
      { timeout: 1500 },
    );
  });

  it('does not say it for a refresh that is over at once', async () => {
    const { rerender } = render(
      <FreshnessLine fresh={fresh} onOpen={() => {}} refreshing />,
    );
    rerender(
      <FreshnessLine fresh={fresh} onOpen={() => {}} refreshing={false} />,
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 350));
    });
    expect(screen.getByRole('button').getAttribute('aria-label')).not.toMatch(
      /Updating/,
    );
  });

  it('steps aside without leaving: still in the page (so nothing below moves) but out of the tab order, the reader and the pointer', () => {
    render(<FreshnessLine fresh={fresh} onOpen={() => {}} hidden />);
    const button = document.querySelector('button') as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button).toHaveAttribute('aria-hidden', 'true');
    expect(button.tabIndex).toBe(-1);
    expect(button.style.pointerEvents).toBe('none');
    expect(parseInt(button.style.minHeight, 10)).toBeGreaterThanOrEqual(44);
  });

  it('shows forecast or earlier-today provenance when scrubbing an hour instead of leaving an empty gap', () => {
    const { rerender } = render(
      <FreshnessLine
        fresh={fresh}
        onOpen={() => {}}
        scrubHour={17}
        nowHour={14}
      />,
    );
    expect(screen.getByRole('button')).toHaveTextContent(/Forecast for 5\spm/);

    rerender(
      <FreshnessLine
        fresh={fresh}
        onOpen={() => {}}
        scrubHour={9}
        nowHour={14}
      />,
    );
    expect(screen.getByRole('button')).toHaveTextContent(
      /Earlier today at 9\sam/,
    );
  });
});
