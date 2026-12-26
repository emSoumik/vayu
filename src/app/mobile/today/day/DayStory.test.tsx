import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreshnessLine, type Fresh } from '../Freshness';
import { DayStory } from './DayStory';
import { arcsOf, keyedWords, plainOf, wordsOf } from './marked';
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
const setup = (over: Partial<Parameters<typeof DayStory>[0]> = {}) => {
  const onLook = vi.fn();
  const props = {
    text: '*Heavy air* now.',
    more: ['*Dust* did it.'],
    aside: 'Air eases in 2 h',
    plan,
    quiet: false,
    aqi: 140,
    nowHour: 9,
    scrub: null,
    place: 'Mumbai',
    playKey: 'a',
    active: true,
    airOut: null,
    onLook,
    ...over,
  };
  const view = render(<DayStory {...props} />);
  const beat = () =>
    view.container.querySelector('[data-story]')?.getAttribute('data-story');
  const line = () =>
    screen
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-haspopup') === 'dialog')
      ?.getAttribute('aria-label')
      ?.replace(/\s/g, ' ')
      // Node versions differ on the case.
      .replace(/[AP]M/g, (x) => x.toLowerCase());
  return { onLook, beat, line, ...view };
};

afterEach(cleanup);

describe('DayStory', () => {
  it('opens on what matters most, then turns the sky to the parts still to come, and comes back', () => {
    const { onLook, beat, line } = setup();
    const next = screen.getByRole('button', { name: 'Next part of the story' });
    expect(beat()).toBe('0');
    expect(line()).toBe('Easy walks until 4 pm');
    expect(onLook).toHaveBeenLastCalledWith(null);
    fireEvent.click(next);
    expect(line()).toBe('Stay in from 4 pm');
    expect(onLook).toHaveBeenLastCalledWith(1);
    fireEvent.click(next);
    expect(line()).toBe('Air eases in 2 h');
    expect(onLook).toHaveBeenLastCalledWith(null);
    fireEvent.click(next);
    expect(beat()).toBe('0');
  });
  it('says only that hour while another one is looked at', () => {
    const { line } = setup({ scrub: 18 });
    expect(line()).toBe('Forecast for 6 pm');
    expect(
      screen.queryByRole('button', { name: 'Next part of the story' }),
    ).toBeNull();
  });
  it('never turns to another part of the day when only now can be described', () => {
    const { onLook, line } = setup({ quiet: true, aqi: 260, aside: null });
    expect(line()).toBe('Stay in for now');
    for (let k = 0; k < 4; k += 1)
      fireEvent.click(
        screen.getByRole('button', { name: 'Next part of the story' }),
      );
    expect(onLook.mock.calls.every(([x]) => x === null)).toBe(true);
  });
});

describe('words that travel', () => {
  const keys = (x: string) => keyedWords(x).map((w) => w.key);
  it('are the same word whatever its capitals and punctuation; joining words stay only beside the same word', () => {
    const a = keys('*Heavy air* in Mumbai now.');
    const b = keys('Now, Mumbai: in the *air*.');
    expect(a.filter((k) => b.includes(k))).toEqual([
      'air|0',
      'mumbai|0',
      'now|0',
    ]);
    expect(keys('Mumbai air is good.')[2]).toBe(keys('Mumbai air is bad.')[2]);
  });
  it('go around each other when they swap', () => {
    const arcs = arcsOf(['air', 'mumbai', 'now'], ['mumbai', 'air', 'now']);
    expect(Math.sign(arcs.get('mumbai') ?? 0)).toBe(1);
    expect(Math.sign(arcs.get('air') ?? 0)).toBe(-1);
    expect(arcs.has('now')).toBe(false);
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
