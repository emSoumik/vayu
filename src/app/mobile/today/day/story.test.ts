import { describe, expect, it } from 'vitest';
import type { AirSeries } from '../../../lib/air/airSeries';
import { dayPlan } from './plan';
import { story } from './story';
import {
  STORY,
  storyAdvice,
  storySay,
  TURNS,
  type StoryKey,
} from './storyCopy';

const H = 3_600_000;
const ZONE = 'Asia/Kolkata';
/** Midnight in India, 25 December 2026. Three days, from the day before. */
const MIDNIGHT = Date.parse('2026-12-24T18:30:00Z');
const label = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

function beats(
  hour: number,
  aqi: (day: number, h: number) => number,
  opts: { pm25?: number; quiet?: boolean; modelled?: boolean } = {},
): string[] {
  const series: AirSeries = {
    timeZone: ZONE,
    fetchedAt: '',
    source: 'live',
    points: Array.from({ length: 72 }, (_, i) => ({
      t: MIDNIGHT + (i - 24) * H,
      aqi: aqi(Math.floor(i / 24) - 1, i % 24),
      pm25: opts.pm25 ?? 60,
      pm10: null,
      no2: null,
      o3: 20,
      kind: 'past' as const,
      driver: null,
    })),
  };
  const nowMs = MIDNIGHT + hour * H;
  return story({
    plan: opts.quiet
      ? null
      : dayPlan({ series, nowMs, timeZone: ZONE, nowAqi: null }),
    series,
    quiet: opts.quiet ?? false,
    aqi: aqi(0, hour),
    modelled: opts.modelled ?? true,
    nowMs,
    timeZone: ZONE,
    say: (key, vars) =>
      vars ? `${key} ${Object.values(vars).join(' ')}` : key,
    d: (key, vars) => (key === 'spanJoin' ? `${vars?.a} to ${vars?.b}` : key),
    label,
  }).map((x) => x.replace(/\u00a0/g, ' '));
}

describe('the story told while resting on now', () => {
  it('says how the day has gone, against yesterday, why, what is coming and what it means', () => {
    const day = (d: number, h: number) =>
      d < 0 ? 100 : h < 8 ? 110 : h === 18 ? 200 : 145;
    expect(beats(14, day, { pm25: 55 })).toEqual([
      'sinceHeavier 145 6 am 110',
      'yHeavier 45',
      'whyPm',
      'peakLater 200 6 pm',
      'body2',
    ]);
  });
  it('turns to tomorrow and to sleep at night', () => {
    const said = beats(22, (d, h) => (d === 1 && h >= 13 && h < 16 ? 90 : 130));
    expect(said).toContain('tomBest 1 to 4 pm');
    expect(said[said.length - 1]).toBe('sleepShut');
    expect(said.join()).not.toMatch(/since|peakLater/);
  });
  it('says nothing modelled when the station and the forecast disagree', () => {
    expect(beats(14, () => 160, { quiet: true })).toEqual(['whyPm']);
    expect(beats(14, () => 40, { quiet: true })).toEqual([]);
  });
  it('never sets a station’s number against a modelled hour', () => {
    const said = beats(14, (_, h) => (h < 8 ? 60 : h > 16 ? 200 : 120), {
      modelled: false,
    }).join();
    expect(said).not.toMatch(/since|peakLater/);
  });
});

describe('its words', () => {
  const ALL = [...Object.entries(STORY), ...Object.entries(TURNS)];
  const VARS: Partial<Record<StoryKey, string[]>> = {
    sinceHeavier: ['from', 'time', 'to'],
    sinceLighter: ['from', 'time', 'to'],
    sinceSame: ['time', 'to'],
    yHeavier: ['n'],
    yLighter: ['n'],
    peakLater: ['n', 'time'],
    tomBest: ['span'],
    tomPeak: ['n', 'time'],
  };
  it('mark whole phrases, and use exactly the facts each beat is given', () => {
    for (const [key, line] of ALL)
      for (const text of [line.en, line.hi]) {
        expect(text.split('*').length % 2, text).toBe(1);
        expect(text, text).toContain('*');
        expect(
          [...text.matchAll(/\{(\w+)\}/g)]
            .map((m) => m[1])
            .filter((x) => x !== 'place' && x !== 'when')
            .sort(),
          text,
        ).toEqual(VARS[key.split('>').pop() as StoryKey] ?? []);
      }
  });
  it('never say a word twice, nor point at a time without naming it', () => {
    for (const [, { en, hi }] of ALL) {
      const said = (en.toLowerCase().match(/[\p{L}{}]+/gu) ?? []).filter(
        (w) => !['to', 'and', 'a', 'the'].includes(w),
      );
      expect(new Set(said).size, en).toBe(said.length);
      const said2 = (hi.match(/[\p{L}\p{M}{}]+/gu) ?? []).filter(
        (w) => !['के', 'की', 'से', 'है', 'पर', 'और', 'में'].includes(w),
      );
      expect(new Set(said2).size, hi).toBe(said2.length);
      expect(en).toMatch(/\{(when|time|span)\}|now|yesterday|tonight/);
    }
  });
  it('pick up the line before and turn it', () => {
    const say = storySay('en', 'Mumbai');
    expect(say('sinceSame', { time: '6 am', to: 140 })).toBe(
      'Mumbai air is *right where it was* at 6 am: near 140.',
    );
    expect(say('ySame')).toBe(
      'Mumbai air is *right where it was* this time yesterday, too.',
    );
    expect(storySay('en', 'Mumbai')('ySame')).toMatch(/rerun/);
  });
  it('name the hour a later part of the day starts', () => {
    const from = { time: '4 pm', tomorrow: false };
    expect(storyAdvice('doOzone', 'en', 'Mumbai', from)).toMatch(/^From 4 pm/);
    expect(
      storyAdvice('doOzone', 'en', 'Mumbai', { ...from, tomorrow: true }),
    ).toMatch(/^Tomorrow from 4 pm/);
  });
  it('never offers a mask against ozone', () => {
    const { en, hi } = STORY.whyOzone;
    expect(en + hi).not.toMatch(/N95|mask|मास्क/i);
  });
  it('fills in the facts', () => {
    expect(storySay('en', 'Mumbai')('yHeavier', { n: 20 })).toMatch(/20/);
  });
});
