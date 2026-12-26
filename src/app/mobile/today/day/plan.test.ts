import { describe, expect, it } from 'vitest';
import type { AirSeries } from '../../../lib/air/airSeries';
import { DAY_COPY, PARA, type DayKey, type ParaKey } from './copy';
import { barScale, dayPlan, hourColour } from './plan';
import { durationText, paragraph, stretchText, usefulLine } from './words';

const ZONE = 'Asia/Kolkata';
/** 00:00 on 25 December 2026 in India. */
const MIDNIGHT = Date.parse('2026-12-25T00:00:00+05:30');
const H = 3_600_000;

const series = (
  aqi: (number | null)[],
  over: { o3?: number; pm25?: number; ozoneFrom?: number } = {},
): AirSeries => ({
  timeZone: ZONE,
  fetchedAt: '',
  source: 'live',
  points: Array.from({ length: 72 }, (_, i) => {
    const day = i - 24;
    return {
      t: MIDNIGHT + day * H,
      aqi: aqi[day] === undefined ? 140 : aqi[day],
      pm25: over.pm25 ?? 52,
      pm10: 90,
      no2: 20,
      o3: day >= (over.ozoneFrom ?? 99) ? (over.o3 ?? 190) : 60,
      kind: 'forecast' as const,
      driver: null,
    };
  }),
});

/** Mumbai, 25 December 2026: an ozone spike from 4 to 10 pm, then a level day. */
const MUMBAI = [
  145, 144, 144, 143, 143, 142, 142, 142, 142, 141, 141, 141, 140, 139, 138,
  138, 167, 185, 191, 188, 177, 160, 147, 149, 150, 150, 150, 150, 150, 150,
  150, 150, 150, 150, 150, 150, 150, 149, 148, 147, 146, 146, 143, 142, 140,
  139, 138, 137,
];

const sayer =
  <K extends string>(
    table: Record<K, { en: string; hi: string }>,
    lang: 'en' | 'hi',
  ) =>
  (key: K, vars: Record<string, string | number> = {}) =>
    table[key][lang].replace(/\{(\w+)\}/g, (_, n: string) => String(vars[n]));
const label = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
const plain = (s: string) => s.replace(/\u00a0/g, ' ');

function tell(
  s: AirSeries,
  hour: number,
  opts: { lang?: 'en' | 'hi'; scrub?: number; quiet?: boolean } = {},
) {
  const nowMs = MIDNIGHT + hour * H;
  const h = Math.floor(hour);
  const lang = opts.lang ?? 'en';
  const d = sayer<DayKey>(DAY_COPY, lang);
  const plan = dayPlan({ series: s, nowMs, timeZone: ZONE, nowAqi: null });
  const value = (x: number) => s.points[24 + x].aqi ?? 0;
  return {
    plan,
    text: plain(
      paragraph({
        plan: opts.quiet ? null : plan,
        aqi: value(opts.scrub ?? h),
        nowAqi: value(h),
        nowHour: h,
        scrub: opts.scrub ?? null,
        place: 'Mumbai',
        p: sayer<ParaKey>(PARA, lang),
        d,
        label,
      }),
    ),
    stretches:
      plan?.stretches.map((_, i) => {
        const t = stretchText(plan, i, d, label);
        return [plain(t.title), t.advice];
      }) ?? [],
    line: plan && usefulLine(plan, nowMs, d),
  };
}

describe('the paragraph follows the day', () => {
  const s = series(MUMBAI, { ozoneFrom: 10 });
  it('looks ahead in the morning', () => {
    expect(tell(s, 7).text).toBe(
      '*A slightly heavy start* in Mumbai, then *worse from 4 pm*. Get outside *before then*.',
    );
  });
  it('says now and next in the day', () => {
    expect(tell(s, 14.5).text).toBe(
      '*A little heavy* in Mumbai now, and *worse from 4 pm*. Head back *before then*.',
    );
  });
  it('names the peak and when it ends', () => {
    expect(tell(s, 16).text).toBe(
      '*The heaviest air today* comes at 6 pm. *Stay in*, windows shut, *until about 10 pm*.',
    );
    expect(tell(s, 18).text).toMatch(/^This is \*the heaviest air today\*/);
    expect(tell(s, 20).text).toMatch(/easing from 10 pm/);
  });
  it('looks back at night, then to tomorrow', () => {
    const { text, plan } = tell(s, 22);
    expect(text).toBe(
      '*Today peaked at 191* around 6 pm, then eased. Tomorrow looks *steadier, near 145*.',
    );
    expect(plan?.tomorrow).toBe(true);
  });
  it('does not recap a day that is only hours old', () => {
    const { text, plan } = tell(s, 1);
    expect(text).not.toMatch(/peaked/);
    expect(plan?.tomorrow).toBe(false);
  });
  it('speaks only of now when the station and the forecast disagree', () => {
    expect(tell(s, 14, { quiet: true }).text).toBe(
      '*A little heavy* in Mumbai now. *Easy walks* are fine, windows shut.',
    );
  });
  it('describes an hour being looked at, past and ahead', () => {
    expect(tell(s, 14, { scrub: 18 }).text).toBe(
      '*Heavy air* in Mumbai at 6 pm. *Stay in*, windows shut.',
    );
    expect(tell(s, 18, { scrub: 9 }).text).toBe(
      '*A little heavy* in Mumbai at 9 am. *Lighter* than now.',
    );
  });
});

describe('stretches', () => {
  it('cuts the day where the advice changes, and never sells a mask against ozone', () => {
    const { stretches, plan, line } = tell(
      series(MUMBAI, { ozoneFrom: 10 }),
      14.5,
    );
    expect(stretches).toEqual([
      ['Easy walks until 4 pm', 'Keep windows shut and skip hard exercise.'],
      ['Stay in, 4 to 10 pm', 'Ozone builds up, and a mask won’t stop it.'],
      ['Air eases from 10 pm', 'Keep windows shut overnight.'],
    ]);
    expect(plan?.hours).toHaveLength(18);
    expect(line).toBe('Air gets heavier in 1 h 30 min');
  });
  it('reads ozone over eight hours, as the index does: the midday gas peak carries the evening number', () => {
    const s = series(MUMBAI);
    // Measured by the model on 25 December: ozone tops out at 2 pm, its 8-hour index at 6 pm.
    const o3 = [
      188, 217, 240, 246, 224, 185, 141, 131, 118, 108, 105, 106, 107,
    ];
    o3.forEach((v, i) => (s.points[24 + 11 + i].o3 = v));
    expect(tell(s, 14).stretches[1][1]).toMatch(/^Ozone/);
  });
  it('advises an N95 only when particles carry the number', () => {
    const heavy = Array<number>(48).fill(172);
    expect(tell(series(heavy, { pm25: 90 }), 12).stretches[0][1]).toMatch(
      /N95/,
    );
    expect(tell(series(heavy, { pm25: 20 }), 12).stretches[0][1]).not.toMatch(
      /N95/,
    );
  });
  it('finds the lightest part of a day that stays heavy', () => {
    const heavy = Array.from({ length: 48 }, (_, i) =>
      i >= 14 && i < 17 ? 182 : 260,
    );
    const { stretches, text } = tell(series(heavy, { pm25: 170 }), 10);
    expect(stretches.map((s) => s[0])).toEqual([
      'Stay in until 2 pm',
      'Lightest air, 2 to 5 pm',
      'Stay in from 5 pm',
    ]);
    expect(text).toMatch(/lightest 2 to 5 pm/);
  });
  it('keeps a level clean day whole', () => {
    const { stretches, text, line } = tell(
      series(Array<number>(48).fill(40), { pm25: 6 }),
      9,
    );
    expect(stretches).toEqual([
      [
        'Good for a walk for the rest of today',
        'Open the windows and head out.',
      ],
    ]);
    expect(text).toBe('*A clean start* in Mumbai, and it *stays that way*.');
    expect(line).toBeNull();
  });
  it('smooths a one-hour lull but keeps a one-hour spike', () => {
    const jitter = MUMBAI.map((v, i) => (i === 19 ? 149 : v));
    expect(tell(series(jitter), 14).plan?.stretches).toHaveLength(3);
    const spike = Array<number>(48).fill(120);
    spike[17] = 165;
    expect(tell(series(spike), 9).stretches[1][0]).toBe('Stay in, 5 to 6 pm');
  });
  it('draws nothing when most of the day is missing', () => {
    expect(tell(series(Array<null>(48).fill(null)), 9).plan).toBeNull();
    expect(
      dayPlan({ series: null, nowMs: MIDNIGHT, timeZone: ZONE, nowAqi: null }),
    ).toBeNull();
  });
});

describe('words', () => {
  it('leaves no unfilled slot in either language at any hour', () => {
    for (const lang of ['en', 'hi'] as const)
      for (const base of [
        MUMBAI,
        Array.from({ length: 48 }, (_, i) => 60 + ((i * 37) % 200)),
        Array<number>(48).fill(320),
      ])
        for (let h = 0; h < 24; h += 1) {
          const r = tell(series(base), h, { lang });
          const all = [r.text, r.line ?? '', ...r.stretches.flat()].join(' ');
          expect(all).not.toMatch(/undefined|NaN|\{/);
          expect((r.text.match(/\*/g) ?? []).length % 2).toBe(0);
        }
  });
  it('says durations to five minutes', () => {
    const d = sayer<DayKey>(DAY_COPY, 'en');
    expect(durationText(92 * 60_000, d)).toBe('1 h 30 min');
    expect(durationText(2 * H, d)).toBe('2 h');
    expect(durationText(1000, d)).toBe('5 min');
  });
});

describe('bars', () => {
  it('uses the whole height for a real swing and stays level on a flat day', () => {
    const at = (xs: number[]) =>
      barScale(xs.map((aqi, i) => ({ t: i, hour: i, aqi, cause: null })));
    expect(at([100, 200])(200)).toBe(1);
    expect(at([100, 200])(100)).toBe(0);
    const flat = at([140, 143]);
    expect(flat(143) - flat(140)).toBeLessThan(0.1);
  });
  it('gets one continuous colour with no jump at a band edge', () => {
    for (let v = 1; v < 480; v += 1) {
      const [a, b] = [hourColour(v), hourColour(v + 1)];
      for (const k of [0, 1, 2]) expect(Math.abs(a[k] - b[k])).toBeLessThan(6);
    }
  });
});
