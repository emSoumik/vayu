import { describe, expect, it } from 'vitest';
import type { AirPollutant } from '../../components/now/airReading';
import type { AirSeries, PollutantId } from '../../lib/air/airSeries';
import { HOUR_MS } from '../../lib/air/time';
import { LANGS, translate } from '../../i18n/translate';
import type { Lang } from '../../i18n/useI18n';
import {
  HEADLINE_COPY,
  aheadOf,
  composeHeadline,
  extractEquilibrium,
  headlineOf,
  intensityOf,
  intraShiftOf,
  outlookOf,
  partOfDayOf,
  secondOf,
  type AheadPoint,
  type HeadlineInput,
  type HeadlineKey,
} from './headline';
import {
  ADVICE_TEMPLATES,
  FOLLOW_TEMPLATES,
  LEAD_TEMPLATES,
  WHEN_NOW,
  WHEN_PART,
  WHEN_STATIC,
  type Trilingual,
} from './headline/copy';
import {
  baselineOf,
  driverSignalOf,
  momentumOf,
  stabilityOf,
} from './headline/signals';
import { hourLabel } from '../helpers';

const IST = 'Asia/Kolkata';
const NOW = Date.UTC(2026, 11, 9, 9, 0); // 9 Dec 2026, 14:30 IST
const at = (h: number, day = 0) => Date.UTC(2026, 11, 9 + day, h - 6, 30);

const point = (
  t: number,
  aqi: number | null,
  pols: Partial<Record<PollutantId, number | null>> = {},
) => ({
  t,
  aqi,
  pm25: pols.pm25 ?? null,
  pm10: pols.pm10 ?? null,
  no2: pols.no2 ?? null,
  o3: pols.o3 ?? null,
  kind: 'forecast' as const,
  driver: null,
});

const ahead = (...aqis: (number | null)[]): AheadPoint[] =>
  aqis.map((aqi, i) => ({ hour: (15 + i) % 24, tomorrow: 15 + i >= 24, aqi }));

const makePols = (
  vals: Partial<Record<PollutantId, number>>,
): AirPollutant[] => [
  {
    id: 'pm25',
    label: 'PM2.5',
    value: vals.pm25 ?? null,
    unit: 'µg/m³',
    guide: 60,
    note: '',
  },
  {
    id: 'pm10',
    label: 'PM10',
    value: vals.pm10 ?? null,
    unit: 'µg/m³',
    guide: 100,
    note: '',
  },
  {
    id: 'no2',
    label: 'NO₂',
    value: vals.no2 ?? null,
    unit: 'µg/m³',
    guide: 80,
    note: '',
  },
  {
    id: 'o3',
    label: 'O₃',
    value: vals.o3 ?? null,
    unit: 'µg/m³',
    guide: 100,
    note: '',
  },
];

const compose = (lang: Lang, over: Partial<HeadlineInput> = {}) =>
  composeHeadline({
    aqi: 72,
    scrub: null,
    nowHour: 14,
    place: 'Indiranagar',
    ahead: ahead(74, 73, 72, 71, 70),
    lang,
    s: (k, v) => translate(lang, k, v),
    hourLabel: (h) => hourLabel(h, lang),
    nowMs: NOW,
    timeZone: IST,
    ...over,
  });

const sentence = (lang: Lang, over: Partial<HeadlineInput> = {}) =>
  compose(lang, over).headline;

describe('outlookOf', () => {
  it('names the first sustained band change with destination band', () => {
    expect(outlookOf(80, ahead(85, 90, 120, 130, 140))).toEqual({
      kind: 'worse',
      hour: 17,
      tomorrow: false,
      toBand: 2,
    });
    expect(outlookOf(120, ahead(110, 90, 80, 70))).toEqual({
      kind: 'better',
      hour: 16,
      tomorrow: false,
      toBand: 1,
    });
  });

  it('ignores one hour over a band edge, and an unconfirmed change', () => {
    expect(outlookOf(95, ahead(104, 96, 97, 98))).toBeNull();
    expect(outlookOf(95, ahead(104, null, 97))).toBeNull();
  });

  it('accepts a change at the very last known hour', () => {
    expect(outlookOf(95, ahead(96, 97, 110))).toEqual({
      kind: 'worse',
      hour: 17,
      tomorrow: false,
      toBand: 2,
    });
  });

  it('reads past midnight and respects the 18h horizon', () => {
    const pts = Array.from({ length: 12 }, (_, i) => ({
      hour: (20 + i) % 24,
      tomorrow: 20 + i >= 24,
      aqi: i < 8 ? 90 : 45,
    }));
    expect(outlookOf(90, pts)).toEqual({
      kind: 'better',
      hour: 4,
      tomorrow: true,
      toBand: 0,
    });
    const far = [
      ...ahead(...Array(18).fill(90)),
      { hour: 9, tomorrow: true, aqi: 30 },
      { hour: 10, tomorrow: true, aqi: 30 },
    ];
    expect(outlookOf(90, far)).toBeNull();
  });

  it('stays quiet when the band holds', () => {
    expect(outlookOf(90, ahead(88, 80, 62, 70, 85))).toBeNull();
    expect(outlookOf(20, ahead(15, 14, 18))).toBeNull();
  });
});

describe('intraShiftOf', () => {
  it('detects sustained large moves within the same band', () => {
    expect(intraShiftOf(95, ahead(90, 80, 70, 68))).toEqual({
      kind: 'better',
      hour: 17,
      tomorrow: false,
    });
    expect(intraShiftOf(55, ahead(60, 76, 82, 85))).toEqual({
      kind: 'worse',
      hour: 16,
      tomorrow: false,
    });
  });

  it('ignores mild wobble or unconfirmed single-hour dips', () => {
    expect(intraShiftOf(80, ahead(75, 70, 72, 74))).toBeNull();
    expect(intraShiftOf(95, ahead(70, 92, 91))).toBeNull();
  });
});

describe('equilibrium signals', () => {
  it('classifies 8 fine-grained AQI intensity tiers and 5 parts of day', () => {
    expect(
      [
        0, 25, 26, 50, 51, 75, 76, 100, 101, 150, 151, 200, 201, 300, 301, 500,
      ].map(intensityOf),
    ).toEqual([
      'crisp',
      'crisp',
      'clean',
      'clean',
      'light',
      'light',
      'borderline',
      'borderline',
      'elevated',
      'elevated',
      'heavy',
      'heavy',
      'severe',
      'severe',
      'extreme',
      'extreme',
    ]);
    expect([2, 6, 10, 14, 19, 23].map(partOfDayOf)).toEqual([
      'night',
      'dawn',
      'morning',
      'afternoon',
      'evening',
      'night',
    ]);
  });

  it('detects short-term clearing and building momentum from recent hours', () => {
    const slots = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      aqi: hour < 13 ? 115 : 80,
      pm25: null,
      state: 'past' as const,
    }));
    expect(momentumOf(80, null, slots, 14, NOW, IST).momentum).toBe('clearing');
    expect(momentumOf(145, null, slots, 14, NOW, IST).momentum).toBe(
      'building',
    );
    expect(momentumOf(116, null, slots, 14, NOW, IST).momentum).toBe('steady');
  });

  it('compares same-hour baseline across previous days', () => {
    const series: AirSeries = {
      timeZone: IST,
      fetchedAt: '',
      source: 'live',
      points: [
        point(at(14, -3), 120),
        point(at(14, -2), 115),
        point(at(14, -1), 125),
        point(at(14, 0), 75),
      ],
    };
    expect(baselineOf(75, series, 14, NOW, IST).baseline).toBe('cleaner');
    expect(baselineOf(165, series, 14, NOW, IST).baseline).toBe('heavier');
    expect(baselineOf(118, series, 14, NOW, IST).baseline).toBe('typical');
  });

  it('measures forward stability as calm, shifting, or volatile', () => {
    expect(stabilityOf(70, ahead(72, 71, 69, 70, 73))).toBe('calm');
    expect(stabilityOf(70, ahead(80, 95, 115, 65, 70))).toBe('volatile');
    expect(stabilityOf(70, ahead(72, 75))).toBe('unknown');
  });

  it('identifies dominant pollutant only when elevated and leading, and flags mixed haze', () => {
    expect(
      driverSignalOf(
        28,
        null,
        makePols({ pm25: 10, o3: 20 }),
        14,
        'now',
        NOW,
        IST,
      )?.dominant,
    ).toBe(false);
    const dust = driverSignalOf(
      120,
      null,
      makePols({ pm25: 35, pm10: 140, no2: 20, o3: 30 }),
      14,
      'now',
      NOW,
      IST,
    );
    expect(dust?.id).toBe('pm10');
    expect(dust?.dominant).toBe(true);
    const mixed = driverSignalOf(
      140,
      null,
      makePols({ pm25: 72, pm10: 118, no2: 10, o3: 15 }),
      14,
      'now',
      NOW,
      IST,
    );
    expect(mixed?.mixed).toBe(true);
    expect(mixed?.dominant).toBe(false);
  });
});

describe('aheadOf & secondOf', () => {
  const series: AirSeries = {
    timeZone: IST,
    fetchedAt: '',
    source: 'live',
    points: Array.from({ length: 48 }, (_, i) =>
      point(at(0) + i * HOUR_MS, 50 + i),
    ),
  };

  it('follows the series across midnight and falls back to today slots', () => {
    const out = aheadOf(series, null, 22, NOW, IST);
    expect(out.slice(0, 3)).toEqual([
      { hour: 23, tomorrow: false, aqi: 73 },
      { hour: 0, tomorrow: true, aqi: 74 },
      { hour: 1, tomorrow: true, aqi: 75 },
    ]);
    expect(out).toHaveLength(18);
    const slots = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      aqi: 40 + hour,
      pm25: null,
      state: 'future' as const,
    }));
    expect(aheadOf(null, slots, 20, NOW, IST).map((p) => p.hour)).toEqual([
      21, 22, 23,
    ]);
    expect(aheadOf(null, null, 20, NOW, IST)).toEqual([]);
  });

  it('preserves secondOf compatibility', () => {
    expect(secondOf(0, null)).toBe('okGood');
    expect(secondOf(1, null)).toBe('okFair');
    expect(secondOf(2, null)).toBeNull();
    expect(
      secondOf(3, { kind: 'better', hour: 8, tomorrow: true, toBand: 1 }),
    ).toBe('better');
  });
});

describe('composeHeadline & headlineOf', () => {
  it('works for any global city and never produces broken possessives', () => {
    const places = [
      { name: 'Reykjavik', tz: 'Atlantic/Reykjavik', aqi: 14 },
      { name: 'Tokyo', tz: 'Asia/Tokyo', aqi: 86 },
      { name: 'Cairo', tz: 'Africa/Cairo', aqi: 142 },
      { name: 'London', tz: 'Europe/London', aqi: 91 },
      { name: 'Delhi', tz: 'Asia/Kolkata', aqi: 268 },
      { name: 'San Francisco', tz: 'America/Los_Angeles', aqi: 34 },
      { name: "St. John's", tz: 'America/St_Johns', aqi: 42 },
      { name: 'Paris', tz: 'Europe/Paris', aqi: 118 },
      { name: 'Lagos', tz: 'Africa/Lagos', aqi: 164 },
      { name: 'My location', tz: 'UTC', aqi: 62 },
    ];
    for (const city of places) {
      const { headline } = compose('en', {
        place: city.name,
        timeZone: city.tz,
        aqi: city.aqi,
      });
      expect(headline).toContain(city.name);
      expect(headline).not.toContain(`${city.name}'s`);
      expect(headline.length).toBeLessThanOrEqual(120);
    }
  });

  it('adapts lead and advice to the dominant pollutant across PM2.5, PM10, O3, and NO2', () => {
    const pm25 = compose('en', {
      place: 'Seattle',
      aqi: 138,
      pollutants: makePols({ pm25: 88, pm10: 50 }),
    });
    expect(pm25.lead).toMatch(/fine haze|fine particles|PM2\.5/i);
    expect(pm25.detail).toBeTruthy();
    expect(pm25.advice).toBeTruthy();

    const pm10 = compose('en', {
      place: 'Phoenix',
      aqi: 138,
      pollutants: makePols({ pm10: 155, pm25: 30 }),
    });
    expect(pm10.lead).toMatch(/dust/i);
    expect(pm10.advice).toMatch(/dust/i);

    const o3 = compose('en', {
      place: 'Athens',
      aqi: 138,
      pollutants: makePols({ o3: 135, pm25: 25 }),
    });
    expect(o3.lead).toMatch(/ozone/i);
    expect(o3.advice).toMatch(/ozone/i);

    const no2 = compose('en', {
      place: 'Milan',
      aqi: 138,
      pollutants: makePols({ no2: 110, pm25: 25 }),
    });
    expect(no2.lead).toMatch(/traffic|NO₂|exhaust|road/i);
    expect(no2.advice).toMatch(/road|street|windows/i);
  });

  it('never calls still-unhealthy relief "fresh" or "cleaner", and never names a cleanest hour', () => {
    const highDrop = sentence('en', {
      place: 'Delhi',
      aqi: 265,
      ahead: ahead(240, 180, 175),
    });
    expect(highDrop).toMatch(/easing|lighter|less heavy/i);
    expect(highDrop).not.toMatch(/fresh|cleaner|clear/i);

    const pts = Array.from({ length: 18 }, (_, i) => ({
      hour: (15 + i) % 24,
      tomorrow: 15 + i >= 24,
      aqi: [
        82, 84, 86, 88, 86, 84, 80, 76, 72, 70, 70, 70, 66, 60, 56, 52, 54, 58,
      ][i],
    }));
    for (const lang of ['en', 'hi', 'kn'] as const) {
      const text = sentence(lang, { aqi: 80, ahead: pts });
      expect(text).not.toMatch(/cleanest|सबसे साफ़|ಅತ್ಯಂತ ಶುದ್ಧ/i);
    }
  });

  it('gives past scrubbed hours a useful retrospective comparison with no forward advice', () => {
    const sameAsNow = compose('en', {
      aqi: 158,
      scrub: 4,
      nowHour: 6,
      nowAqi: 160,
    });
    expect(sameAsNow.lead).toMatch(/at 4\sam\.$/);
    expect(sameAsNow.detail).toMatch(/right now/i);
    expect(sameAsNow.advice).toBeNull();
    expect(sameAsNow.equilibrium?.temporal).toBe('past');
    expect(sameAsNow.equilibrium?.nowAqi).toBe(160);

    const lighterEarlier = compose('en', {
      aqi: 95,
      scrub: 4,
      nowHour: 6,
      nowAqi: 160,
    });
    expect(lighterEarlier.detail).toMatch(/lighter than right now/i);
    expect(lighterEarlier.advice).toBeNull();

    const heavierStillBad = compose('en', {
      aqi: 192,
      scrub: 4,
      nowHour: 6,
      nowAqi: 160,
    });
    expect(heavierStillBad.detail).toMatch(/heavier|thicker/i);
    expect(heavierStillBad.detail).not.toMatch(/fresh|cleared/i);

    const heavierNowGood = compose('en', {
      aqi: 140,
      scrub: 4,
      nowHour: 6,
      nowAqi: 38,
    });
    expect(heavierNowGood.detail).toMatch(/clear/i);

    const noNow = compose('en', {
      aqi: 120,
      scrub: 4,
      nowHour: 6,
      nowAqi: null,
    });
    expect(noNow.detail).toBeTruthy();
    expect(noNow.advice).toBeNull();
  });

  it('includes dominant pollutant or momentum context on past scrubbed hours via indexed series', () => {
    const series: AirSeries = {
      timeZone: IST,
      fetchedAt: '',
      source: 'live',
      points: [
        point(at(1), 110, { pm25: 60 }),
        point(at(2), 115, { pm25: 62 }),
        point(at(3), 130, { pm25: 75 }),
        point(at(4), 158, { pm25: 95, pm10: 60, o3: 20, no2: 20 }),
        point(at(5), 159, { pm25: 96 }),
        point(at(6), 160, { pm25: 97 }),
        point(at(7), 161, { pm25: 98 }),
      ],
    };
    const past = compose('en', {
      aqi: 158,
      scrub: 4,
      nowHour: 6,
      nowAqi: 160,
      series,
    });
    expect(past.detail).toMatch(/right now/i);
    expect(past.detail).toMatch(/PM2\.5|fine particles/i);
    expect(past.advice).toBeNull();

    const noDriverBuilding = compose('en', {
      aqi: 158,
      scrub: 4,
      nowHour: 6,
      nowAqi: 160,
      series: {
        ...series,
        points: series.points.map((p) => ({
          ...p,
          pm25: null,
          pm10: null,
          o3: null,
          no2: null,
        })),
      },
    });
    expect(noDriverBuilding.detail).toMatch(/climbing|building/i);
  });

  it('splits copy into a crisp 1-2 line lead and a calm supporting detail line', () => {
    const good = compose('en', {
      place: 'Zurich',
      aqi: 18,
      ahead: ahead(19, 18, 20, 19),
    });
    expect(good.lead.length).toBeLessThanOrEqual(65);
    expect(good.detail).toBeTruthy();
    expect(good.advice).toBeNull();

    const sensitive = compose('en', {
      place: 'Cairo',
      aqi: 135,
      ahead: ahead(130, 88, 80),
    });
    expect(sensitive.lead.length).toBeLessThanOrEqual(65);
    expect(sensitive.detail).toContain(sensitive.advice as string);
    expect(sensitive.detail).toMatch(/4\spm/i);
  });

  it('shows tailored advice for sensitive and above on now/future hours, and none for good/moderate', () => {
    expect(compose('en', { aqi: 30 }).advice).toBeNull();
    expect(compose('en', { aqi: 85 }).advice).toBeNull();
    expect(compose('en', { aqi: 125 }).advice).toBeTruthy();
    expect(compose('en', { aqi: 175 }).advice).toBeTruthy();
    expect(compose('en', { aqi: 245 }).advice).toBeTruthy();
    expect(compose('en', { aqi: 380 }).advice).toBeTruthy();
  });

  it('is deterministic for the same inputs yet richly unique across cities, hours, days, and conditions', () => {
    const a = compose('en', {
      place: 'Zurich',
      aqi: 22,
      nowHour: 9,
      nowMs: NOW,
    });
    const b = compose('en', {
      place: 'Zurich',
      aqi: 22,
      nowHour: 9,
      nowMs: NOW,
    });
    expect(a.headline).toBe(b.headline);
    expect(a.advice).toBe(b.advice);

    const samples = new Set<string>();
    const cities = [
      'Zurich',
      'Bengaluru',
      'Tokyo',
      'Cairo',
      'London',
      'Sydney',
      'Mexico City',
      'Seoul',
    ];
    const aqis = [18, 42, 66, 92, 130, 178, 255, 340];
    for (let i = 0; i < cities.length; i++) {
      for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
        const text = headlineOf({
          aqi: aqis[i],
          scrub: null,
          nowHour: (7 + i * 3 + dayOffset * 4) % 24,
          place: cities[i],
          ahead: ahead(
            aqis[i] + (dayOffset === 1 ? 45 : dayOffset === 2 ? -45 : 2),
            aqis[i] + (dayOffset === 1 ? 50 : dayOffset === 2 ? -50 : 1),
          ),
          lang: 'en',
          s: (k, v) => translate('en', k, v),
          hourLabel: (h) => hourLabel(h, 'en'),
          nowMs: NOW + dayOffset * 24 * HOUR_MS,
          timeZone: 'UTC',
        });
        samples.add(text);
      }
    }
    expect(samples.size).toBeGreaterThanOrEqual(20);
  });

  it('handles missing, scrubbed-empty, zero, and extreme AQI values cleanly', () => {
    expect(sentence('en', { aqi: null })).toBe(translate('en', 'airNoValue'));
    expect(sentence('en', { aqi: null, scrub: 20 })).toBe(
      translate('en', 'hourNoData'),
    );
    expect(sentence('en', { aqi: Number.NaN })).toBe(
      translate('en', 'airNoValue'),
    );
    expect(compose('en', { aqi: 0 }).equilibrium?.intensity).toBe('crisp');
    expect(compose('en', { aqi: 500 }).equilibrium?.intensity).toBe('extreme');
  });

  it('reads naturally in Hindi and Kannada with a 24-hour clock', () => {
    const hiWorse = sentence('hi', { aqi: 30, ahead: ahead(32, 120, 130) });
    expect(hiWorse).toContain('16:00');
    expect(hiWorse).toContain('Indiranagar');

    const knBetter = sentence('kn', {
      aqi: 130,
      ahead: [
        { hour: 6, tomorrow: true, aqi: 60 },
        { hour: 7, tomorrow: true, aqi: 60 },
      ],
    });
    expect(knBetter).toContain('ನಾಳೆ 06:00');
    expect(knBetter).toContain('Indiranagar');
  });

  it('exports extractEquilibrium with full signal snapshot', () => {
    const eq = extractEquilibrium({
      aqi: 90,
      scrub: null,
      nowHour: 14,
      ahead: ahead(90, 88, 92, 89),
      nowMs: NOW,
      timeZone: IST,
    });
    expect(eq.band).toBe(1);
    expect(eq.intensity).toBe('borderline');
    expect(eq.stability).toBe('calm');
    expect(eq.partOfDay).toBe('afternoon');
  });
});

describe('trilingual copy catalog integrity', () => {
  const allEntries: Trilingual[] = [
    ...WHEN_NOW,
    ...Object.values(WHEN_PART).flat(),
    ...Object.values(WHEN_STATIC),
    ...Object.values(LEAD_TEMPLATES).flat(),
    ...Object.values(FOLLOW_TEMPLATES).flat(),
    ...Object.values(ADVICE_TEMPLATES).flat(),
    ...Object.values(HEADLINE_COPY),
  ];

  it('has non-empty en, hi, kn strings with identical placeholders for every template', () => {
    const placeholders = (text: string) =>
      (text.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const entry of allEntries) {
      const enPh = placeholders(entry.en);
      for (const lang of LANGS.map((l) => l.code)) {
        expect(entry[lang].trim().length).toBeGreaterThan(0);
        expect(placeholders(entry[lang])).toBe(enPh);
      }
    }
  });

  it('keeps copy plain, human, and concise without jargon, exclamation marks, or em/en dashes', () => {
    for (const entry of allEntries) {
      for (const lang of LANGS.map((l) => l.code)) {
        expect(entry[lang]).not.toMatch(/[—–]/);
        expect(entry[lang]).not.toContain('!');
      }
    }
    for (const entry of [
      ...Object.values(LEAD_TEMPLATES).flat(),
      ...Object.values(FOLLOW_TEMPLATES).flat(),
    ]) {
      expect(entry.en).not.toMatch(
        /air index|elevated air levels|particulate matter/i,
      );
      for (const lang of LANGS.map((l) => l.code)) {
        expect(entry[lang]).not.toMatch(/cleanest|सबसे साफ़|ಅತ್ಯಂತ ಶುದ್ಧ/i);
      }
    }
    for (const entry of Object.values(LEAD_TEMPLATES).flat()) {
      expect(
        entry.en
          .replace('{place}', 'Bengaluru')
          .replace('{when}', 'this afternoon').length,
      ).toBeLessThanOrEqual(68);
    }
  });

  it('keeps HEADLINE_COPY keys valid', () => {
    for (const key of Object.keys(HEADLINE_COPY) as HeadlineKey[]) {
      expect(HEADLINE_COPY[key].en.length).toBeGreaterThan(0);
    }
  });
});
