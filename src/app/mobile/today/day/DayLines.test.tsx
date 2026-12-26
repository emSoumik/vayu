import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreshnessLine, type Fresh } from '../Freshness';
import { DayLines } from './DayLines';
import { plainOf, wordsOf } from './marked';
import type { DayPlan, Stretch } from './plan';

const stretch = (over: Partial<Stretch>): Stretch => ({
  from: 6,
  to: 16,
  level: 'caution',
  lightest: false,
  peak: 140,
  cause: 'pm',
  eases: false,
  ...over,
});
const plan: DayPlan = {
  phase: 'day',
  hours: Array.from({ length: 18 }, (_, i) => ({
    t: i,
    hour: i + 6,
    aqi: i < 10 ? 140 : 180,
    cause: 'pm',
  })),
  tomorrow: false,
  stretches: [
    stretch({}),
    stretch({ from: 16, to: 24, level: 'avoid', peak: 180 }),
  ],
  current: 0,
  next: { kind: 'steady' },
  recap: null,
  outlook: null,
  change: null,
};
const texts = [
  { title: '*Easy walks* until 4 pm', advice: 'Windows shut.' },
  { title: '*Stay in* from 4 pm', advice: 'Wear an N95.' },
];
const setup = (over: Partial<Parameters<typeof DayLines>[0]> = {}) => {
  const onOpen = vi.fn();
  const onLook = vi.fn();
  const props = {
    plan,
    texts,
    only: null,
    lookHour: null,
    playKey: 'a',
    playable: false,
    lang: 'en' as const,
    label: 'Your day',
    onOpen,
    onLook,
    ...over,
  };
  const view = render(<DayLines {...props} />);
  return { onOpen, onLook, props, ...view };
};
const pressed = () =>
  screen
    .getAllByRole('button', { pressed: true })
    .map((b) => b.getAttribute('aria-label'));

afterEach(cleanup);

describe('DayLines', () => {
  it('opens on now, and a tap shows that stretch and opens its guide', () => {
    const { onOpen, onLook } = setup();
    expect(onLook).toHaveBeenLastCalledWith(null);
    expect(pressed()).toEqual(['Easy walks until 4 pm. Windows shut.']);
    fireEvent.click(screen.getByRole('button', { name: /^Stay in from/ }));
    expect(pressed()).toEqual(['Stay in from 4 pm. Wear an N95.']);
    expect(onLook).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: /^Stay in from/ }));
    expect(onOpen).toHaveBeenCalledWith(1, expect.anything());
  });
  it('follows an hour chosen elsewhere, and starts afresh for another place', () => {
    const { rerender, props } = setup({ lookHour: 18 });
    expect(pressed()).toEqual(['Stay in from 4 pm. Wear an N95.']);
    rerender(<DayLines {...props} lookHour={null} />);
    fireEvent.click(screen.getByRole('button', { name: /^Stay in from/ }));
    rerender(<DayLines {...props} lookHour={9} />);
    rerender(<DayLines {...props} lookHour={null} />);
    expect(pressed()).toEqual(['Easy walks until 4 pm. Windows shut.']);
    fireEvent.click(screen.getByRole('button', { name: /^Stay in from/ }));
    rerender(<DayLines {...props} lookHour={null} playKey="b" />);
    expect(pressed()).toEqual(['Easy walks until 4 pm. Windows shut.']);
  });
  it('offers no stretches when only now can be described, and names every line at once', () => {
    const { onOpen } = setup({
      only: [
        { title: '*Stay in for now*', advice: 'Windows shut.' },
        { title: '*Sensitive people*', advice: 'Go out only if you must.' },
      ],
    });
    expect(screen.queryAllByRole('button', { pressed: true })).toEqual([]);
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Stay in for now. Windows shut. Sensitive people. Go out only if you must.',
      }),
    );
    expect(onOpen).toHaveBeenCalledWith(null, expect.anything());
  });
});

describe('marked text', () => {
  it('keeps a full stop with its word and survives stray asterisks', () => {
    const words = wordsOf('Head back *before then*.');
    expect(words.map((w) => w.map((x) => x.text).join(''))).toEqual([
      'Head',
      'back',
      'before',
      'then.',
    ]);
    expect(words[3].map((x) => x.strong)).toEqual([true, false]);
    expect(
      wordsOf('a * b*')
        .flat()
        .map((x) => x.text),
    ).toEqual(['a', 'b']);
    expect(plainOf('*a* b')).toBe('a b');
  });
});

describe('the useful line', () => {
  const fresh: Fresh = {
    kind: 'modelled',
    fetchedAt: new Date().toISOString(),
    readingAt: null,
    source: 'x',
    locationLabel: 'Home',
  };
  it('speaks for live data only: a demo always says it is a demo', () => {
    render(
      <FreshnessLine fresh={fresh} onOpen={() => {}} useful="Air eases" />,
    );
    expect(screen.getByRole('button', { name: /^Air eases/ })).toBeVisible();
    cleanup();
    render(
      <FreshnessLine
        fresh={{ ...fresh, kind: 'demo' }}
        onOpen={() => {}}
        useful="Air eases"
      />,
    );
    expect(screen.getByRole('button', { name: /^Demo/ })).toBeVisible();
  });
});
