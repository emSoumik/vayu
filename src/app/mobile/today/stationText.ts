/** Words for a CPCB station reading, shared by the Today card and the freshness line and sheet. */
import type { CopyTable } from '../copy';
import type { IndiaBand } from '../../lib/air/cpcb';

export const STATION_COPY = {
  distUnder: { en: 'under 1 km away', hi: '1 किमी से कम दूर' },
  distAbout: { en: 'about {km} km away', hi: 'करीब {km} किमी दूर' },
  distShortUnder: { en: 'under 1 km', hi: '1 किमी से कम' },
  distShort: { en: '{km} km', hi: '{km} किमी' },
  india: { en: 'India AQI {n}', hi: 'भारत AQI {n}' },
  usDayAverage: { en: 'US AQI · 24-hour average', hi: 'US AQI · 24 घंटे का औसत' },
  dayAverage: { en: '{band} · 24-hour average', hi: '{band} · 24 घंटे का औसत' },
  pmNow: { en: 'PM2.5 now {n}', hi: 'अभी PM2.5 {n}' },
  pmUnit: { en: 'µg/m³ · modelled', hi: 'µg/m³ · मॉडल अनुमान' },
  good: { en: 'Good', hi: 'अच्छा' },
  satisfactory: { en: 'Satisfactory', hi: 'संतोषजनक' },
  moderate: { en: 'Moderate', hi: 'मध्यम' },
  poor: { en: 'Poor', hi: 'खराब' },
  veryPoor: { en: 'Very poor', hi: 'बहुत खराब' },
  severe: { en: 'Severe', hi: 'गंभीर' },
  measuredAt: { en: 'Measured at {name}', hi: '{name} पर मापा गया' },
  trustMeasured: {
    en: 'A measured reading from an official station',
    hi: 'आधिकारिक स्टेशन की मापी हुई रीडिंग',
  },
  measuredBody: {
    en: 'From CPCB, India’s Central Pollution Control Board: the 24-hour average at {name}, {dist}. India AQI is CPCB’s own scale (0 to 500). The big number is the same air on the US scale, worked out from CPCB’s particle readings (PM2.5 and PM10). PM2.5 now is a modelled estimate for this hour, so it can differ a lot from the 24-hour average. Hours after now, the pollutant tiles and the chart are modelled too.',
    hi: 'CPCB (केंद्रीय प्रदूषण नियंत्रण बोर्ड) से: {name} का 24 घंटे का औसत, {dist}। भारत AQI CPCB का अपना पैमाना है (0 से 500)। बड़ा अंक इसी हवा का US पैमाने पर रूप है, जो CPCB के PM2.5 और PM10 से निकाला गया है। “अभी PM2.5” इस घंटे का मॉडल अनुमान है, इसलिए वह 24 घंटे के औसत से काफ़ी अलग हो सकता है। अभी के बाद के घंटे, प्रदूषक टाइल और चार्ट भी मॉडल के अनुमान हैं।',
  },
  measuredBodyBeside: {
    en: 'From CPCB, India’s Central Pollution Control Board: the 24-hour average at {name}, {dist}. India AQI is CPCB’s own scale (0 to 500). The big number above is still a modelled estimate for this spot.',
    hi: 'CPCB (केंद्रीय प्रदूषण नियंत्रण बोर्ड) से: {name} का 24 घंटे का औसत, {dist}। भारत AQI CPCB का अपना पैमाना है (0 से 500)। ऊपर का बड़ा अंक अब भी इस जगह का मॉडल अनुमान है।',
  },
} satisfies CopyTable<string>;

type T = (
  key: keyof typeof STATION_COPY,
  vars?: Record<string, string | number>,
) => string;

/** "Kherwadi_Bandra East, Mumbai - MPCB" becomes "Kherwadi, Bandra East, Mumbai". */
export function stationName(raw: string): string {
  return raw
    .replace(/\s+-\s+[^-,]+$/, '')
    .replace(/_+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "3 km", for the freshness line. */
export function distanceShort(km: number, t: T): string {
  const whole = Math.round(km);
  return whole < 1 ? t('distShortUnder') : t('distShort', { km: whole });
}

/** Whole kilometres: "under 1 km away", "about 3 km away". */
export function distanceText(km: number, t: T): string {
  const whole = Math.round(km);
  return whole < 1 ? t('distUnder') : t('distAbout', { km: whole });
}

export const bandText = (band: IndiaBand, t: T): string => t(band);
