/**
 * Category words in a place query ("metro", "cafe near me", "बस स्टॉप"): what kind of place is meant, which OSM tags find it,
 * and how far to look. Pure: shared by /api/places and the app.
 */
import { distanceKm } from './distance';
import type { PlaceCategory } from './photon';
import { normaliseText } from './search';

export type IntentId =
  | 'metro'
  | 'train'
  | 'busStop'
  | 'busStation'
  | 'airport'
  | 'cafe'
  | 'restaurant'
  | 'hospital'
  | 'pharmacy'
  | 'atm'
  | 'fuel'
  | 'park'
  | 'mall'
  | 'hotel';

export interface PlaceIntent {
  id: IntentId;
  /** Phrases that name the category, English first, then Hindi and Kannada. Matched as whole words; a trailing English "s" is ignored. */
  words: string[];
  /** Photon osm_tag filters (key:value) for a "nearest of this kind" lookup. */
  tags: string[];
  /** The categories (photon.categoryOf) a matching row has. */
  categories: PlaceCategory[];
  /** How far a "nearest" lookup reaches: a bus stop is useless 10 km away, an airport is not. */
  radiusKm: number;
  /** What to search as text when the query is only the category word. */
  text: string;
  /** Rows of the right tag that are usually not what the word means (mainline stations for "metro", airstrips for "airport"); they go last in their group. */
  demote?: RegExp;
  /** Sparse networks (metros): after the nearest ones, the next city that has one is worth showing. */
  nextCity?: boolean;
}

export const INTENTS: readonly PlaceIntent[] = [
  {
    id: 'metro',
    words: [
      'metro',
      'metro station',
      'metro rail',
      'namma metro',
      'subway',
      'subway station',
      'underground',
      'tube',
      'tube station',
      'मेट्रो',
      'मेट्रो स्टेशन',
      'ಮೆಟ್ರೋ',
      'ಮೆಟ್ರೊ',
      'ಮೆಟ್ರೋ ನಿಲ್ದಾಣ',
      '地下鉄',
      '地下鉄駅',
      '地铁',
      '地铁站',
      'மெட்ரோ',
      'métro',
    ],
    tags: ['railway:station'],
    categories: ['station'],
    radiusKm: 15,
    text: 'metro station',
    demote: /\b(railway|junction|jn|terminus|cantonment|halt)\b/i,
    nextCity: true,
  },
  {
    id: 'train',
    words: [
      'station',
      'train',
      'train station',
      'railway',
      'railway station',
      'rail station',
      'रेलवे',
      'रेलवे स्टेशन',
      'स्टेशन',
      'ट्रेन',
      'ರೈಲು',
      'ರೈಲು ನಿಲ್ದಾಣ',
      'ರೈಲ್ವೆ ನಿಲ್ದಾಣ',
      'ನಿಲ್ದಾಣ',
      '駅',
      '鉄道',
      '電車',
      '火车站',
      '车站',
      'ரயில் நிலையம்',
      'estación',
      'gare',
    ],
    tags: ['railway:station', 'railway:halt'],
    categories: ['station'],
    radiusKm: 20,
    text: 'railway station',
  },
  {
    id: 'busStop',
    words: [
      'bus',
      'bus stop',
      'bus shelter',
      'बस',
      'बस स्टॉप',
      'ಬಸ್',
      'ಬಸ್ ನಿಲುಗಡೆ',
      'ಬಸ್ ಸ್ಟಾಪ್',
      'バス停',
      'バス',
      '公交站',
      '公交',
      'பேருந்து நிறுத்தம்',
    ],
    tags: ['highway:bus_stop'],
    categories: ['busStop'],
    radiusKm: 3,
    text: 'bus stop',
  },
  {
    id: 'busStation',
    words: [
      'bus stand',
      'bus station',
      'bus depot',
      'bus terminal',
      'बस अड्डा',
      'बस स्टैंड',
      'ಬಸ್ ನಿಲ್ದಾಣ',
      'ಬಸ್ ಸ್ಟ್ಯಾಂಡ್',
      'バスターミナル',
      '汽车站',
      'பேருந்து நிலையம்',
    ],
    tags: ['amenity:bus_station'],
    categories: ['busStation'],
    radiusKm: 25,
    text: 'bus station',
  },
  {
    id: 'airport',
    words: [
      'airport',
      'aerodrome',
      'हवाई अड्डा',
      'एयरपोर्ट',
      'ವಿಮಾನ ನಿಲ್ದಾಣ',
      '空港',
      '机场',
      'விமான நிலையம்',
      'aeropuerto',
      'aéroport',
    ],
    tags: ['aeroway:aerodrome'],
    categories: ['airport'],
    radiusKm: 60,
    text: 'airport',
    demote:
      /\b(air ?force|air ?field|airstrip|aerodrome|helipad|heliport|flying club|naval)\b/i,
  },
  {
    id: 'cafe',
    words: [
      'cafe',
      'coffee',
      'coffee shop',
      'कैफे',
      'कॉफी',
      'ಕಾಫಿ',
      'ಕೆಫೆ',
      'カフェ',
      '喫茶店',
      'コーヒー',
      '咖啡',
      '咖啡馆',
      'café',
    ],
    tags: ['amenity:cafe'],
    categories: ['food'],
    radiusKm: 5,
    text: 'cafe',
  },
  {
    id: 'restaurant',
    words: [
      'restaurant',
      'food',
      'dining',
      'रेस्टोरेंट',
      'रेस्तरां',
      'खाना',
      'ರೆಸ್ಟೋರೆಂಟ್',
      'ಊಟ',
      'レストラン',
      '食堂',
      '餐厅',
      '饭店',
      'restaurante',
    ],
    tags: ['amenity:restaurant', 'amenity:fast_food'],
    categories: ['food'],
    radiusKm: 5,
    text: 'restaurant',
  },
  {
    id: 'hospital',
    words: [
      'hospital',
      'अस्पताल',
      'ಆಸ್ಪತ್ರೆ',
      '病院',
      '医院',
      'மருத்துவமனை',
      'hôpital',
    ],
    tags: ['amenity:hospital'],
    categories: ['health'],
    radiusKm: 10,
    text: 'hospital',
  },
  {
    id: 'pharmacy',
    words: [
      'pharmacy',
      'pharmacies',
      'chemist',
      'medical store',
      'medical shop',
      'फार्मेसी',
      'दवा की दुकान',
      'ಔಷಧಾಲಯ',
      '薬局',
      '药店',
      'farmacia',
      'pharmacie',
    ],
    tags: ['amenity:pharmacy'],
    categories: ['health'],
    radiusKm: 5,
    text: 'pharmacy',
  },
  {
    id: 'atm',
    words: ['atm', 'cash machine', 'एटीएम', 'ಎटीಎಂ', 'ಎಟಿಎಂ'],
    tags: ['amenity:atm'],
    categories: ['place'],
    radiusKm: 3,
    text: 'atm',
  },
  {
    id: 'fuel',
    words: [
      'petrol',
      'petrol pump',
      'petrol bunk',
      'petrol station',
      'fuel',
      'fuel station',
      'gas station',
      'पेट्रोल',
      'पेट्रोल पंप',
      'ಪೆಟ್ರೋಲ್',
      'ಪೆಟ್ರೋಲ್ ಬಂಕ್',
      'ガソリンスタンド',
      '加油站',
    ],
    tags: ['amenity:fuel'],
    categories: ['place'],
    radiusKm: 10,
    text: 'petrol pump',
  },
  {
    id: 'park',
    words: [
      'park',
      'garden',
      'पार्क',
      'उद्यान',
      'बगीचा',
      'ಪಾರ್ಕ್',
      'ಉದ್ಯಾನ',
      'ಉದ್ಯಾನವನ',
      '公園',
      '公园',
      'பூங்கா',
      'parque',
      'parc',
    ],
    tags: ['leisure:park'],
    categories: ['park'],
    radiusKm: 5,
    text: 'park',
  },
  {
    id: 'mall',
    words: [
      'mall',
      'shopping mall',
      'shopping centre',
      'shopping center',
      'मॉल',
      'ಮಾಲ್',
      'モール',
      'ショッピングモール',
      '商场',
    ],
    tags: ['shop:mall'],
    categories: ['shop'],
    radiusKm: 15,
    text: 'mall',
  },
  {
    id: 'hotel',
    words: [
      'hotel',
      'lodge',
      'होटल',
      'ಹೋಟೆಲ್',
      'ಲಾಡ್ಜ್',
      'ホテル',
      '酒店',
      '宾馆',
      'hôtel',
    ],
    tags: ['tourism:hotel'],
    categories: ['hotel'],
    radiusKm: 10,
    text: 'hotel',
  },
];

/** Words that only say "near me": dropped once a category is found ("metro near me" is just "metro"). */
const FILLER = new Set([
  'near',
  'me',
  'nearest',
  'nearby',
  'closest',
  'around',
  'here',
  'पास',
  'नज़दीकी',
  'नजदीकी',
  'ಹತ್ತಿರ',
  'ಹತ್ತಿರದ',
]);

/** Lower-case words of a text, accents stripped; Devanagari and Kannada vowel signs stay inside their word. */
export function tokensOf(value: string): string[] {
  return normaliseText(value)
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
}

/** "metros" is "metro"; short words ("bus") and Indic words are left alone. */
const singular = (w: string) =>
  w.length >= 4 && /^[a-z]+s$/.test(w) && !w.endsWith('ss')
    ? w.slice(0, -1)
    : w;

interface PhraseEntry {
  intent: PlaceIntent;
  words: string[];
}

interface IntentIndex {
  byFirstToken: Map<string, PhraseEntry[]>;
  cjkSuffix: PhraseEntry[];
  wordsByCategory: Map<PlaceCategory, Set<string>>;
}

let intentIndex: IntentIndex | null = null;

function getIntentIndex(): IntentIndex {
  if (intentIndex) return intentIndex;
  const phrases = INTENTS.flatMap((intent) =>
    intent.words.map((w) => ({ intent, words: tokensOf(w).map(singular) })),
  )
    .filter((p) => p.words.length > 0)
    .sort((a, b) => b.words.length - a.words.length);

  const byFirstToken = new Map<string, PhraseEntry[]>();
  const wordsByCategory = new Map<PlaceCategory, Set<string>>();
  for (const phrase of phrases) {
    const first = phrase.words[0];
    let bucket = byFirstToken.get(first);
    if (!bucket) {
      bucket = [];
      byFirstToken.set(first, bucket);
    }
    bucket.push(phrase);
    for (const cat of phrase.intent.categories) {
      let words = wordsByCategory.get(cat);
      if (!words) {
        words = new Set();
        wordsByCategory.set(cat, words);
      }
      for (const w of phrase.words) words.add(w);
    }
  }

  const cjkSuffix = phrases
    .filter(
      (p) =>
        p.words.length === 1 && /[\u3040-\u30ff\u3400-\u9fff]/.test(p.words[0]),
    )
    .sort((a, b) => b.words[0].length - a.words[0].length);

  intentIndex = { byFirstToken, cjkSuffix, wordsByCategory };
  return intentIndex;
}

export interface ParsedQuery {
  intent: PlaceIntent | null;
  /** The query without the category words (and, with a category, without "near me" words). Empty = only the category was typed. */
  rest: string[];
  /** The words that named the category, as typed. */
  categoryWords: string[];
  /** Every word of the query, normalised. */
  tokens: string[];
}

/** Finds the longest category phrase in the query, as whole words ("gas station" beats "station") or CJK suffix ("渋谷駅"). */
export function parseQuery(query: string): ParsedQuery {
  const tokens = tokensOf(query);
  const flat = tokens.map(singular);
  const { byFirstToken, cjkSuffix } = getIntentIndex();
  let best: { phrase: PhraseEntry; index: number } | null = null;
  for (let i = 0; i < flat.length; i += 1) {
    const candidates = byFirstToken.get(flat[i]);
    if (!candidates) continue;
    for (const phrase of candidates) {
      const n = phrase.words.length;
      if (best && n <= best.phrase.words.length) break;
      if (i + n > flat.length) continue;
      let match = true;
      for (let j = 1; j < n; j += 1) {
        if (flat[i + j] !== phrase.words[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        best = { phrase, index: i };
        break;
      }
    }
  }
  if (best) {
    const { phrase, index } = best;
    const n = phrase.words.length;
    const rest = tokens.filter(
      (_, k) => (k < index || k >= index + n) && !FILLER.has(tokens[k]),
    );
    return {
      intent: phrase.intent,
      rest,
      categoryWords: tokens.slice(index, index + n),
      tokens,
    };
  }
  // CJK queries omit spaces ("渋谷駅" = Shibuya + station, "東京公園" = Tokyo + park).
  if (tokens.length === 1) {
    const t = tokens[0];
    for (const phrase of cjkSuffix) {
      const suffix = phrase.words[0];
      if (t.length > suffix.length && t.endsWith(suffix)) {
        const stem = t.slice(0, t.length - suffix.length);
        return {
          intent: phrase.intent,
          rest: [stem],
          categoryWords: [suffix],
          tokens: [stem, suffix],
        };
      }
    }
  }
  return { intent: null, rest: tokens, categoryWords: [], tokens };
}

/**
 * True when the whole word (or its singular) is a category word for `category`: what lets "metro" find a picked station
 * called "Indiranagar". The catch-all 'place' (ATMs, petrol pumps, cities) never matches, or "station" would mean every city.
 */
export function isCategoryWord(
  word: string,
  category: PlaceCategory | undefined,
): boolean {
  if (!category || category === 'place') return false;
  return (
    getIntentIndex().wordsByCategory.get(category)?.has(singular(word)) ?? false
  );
}

/** Cities with a metro network (approximate centre), for "the next city's metro" after your own. */
export const METRO_CITIES: readonly {
  name: string;
  latitude: number;
  longitude: number;
}[] = [
  { name: 'Delhi', latitude: 28.632, longitude: 77.219 },
  { name: 'Noida', latitude: 28.57, longitude: 77.321 },
  { name: 'Gurugram', latitude: 28.459, longitude: 77.026 },
  { name: 'Meerut', latitude: 28.984, longitude: 77.706 },
  { name: 'Mumbai', latitude: 19.076, longitude: 72.878 },
  { name: 'Navi Mumbai', latitude: 19.033, longitude: 73.03 },
  { name: 'Pune', latitude: 18.52, longitude: 73.856 },
  { name: 'Bengaluru', latitude: 12.972, longitude: 77.594 },
  { name: 'Chennai', latitude: 13.083, longitude: 80.27 },
  { name: 'Hyderabad', latitude: 17.385, longitude: 78.487 },
  { name: 'Kolkata', latitude: 22.573, longitude: 88.364 },
  { name: 'Kochi', latitude: 9.982, longitude: 76.285 },
  { name: 'Jaipur', latitude: 26.912, longitude: 75.787 },
  { name: 'Lucknow', latitude: 26.847, longitude: 80.947 },
  { name: 'Kanpur', latitude: 26.449, longitude: 80.332 },
  { name: 'Agra', latitude: 27.176, longitude: 78.008 },
  { name: 'Ahmedabad', latitude: 23.023, longitude: 72.571 },
  { name: 'Nagpur', latitude: 21.146, longitude: 79.088 },
  { name: 'Bhopal', latitude: 23.259, longitude: 77.413 },
  { name: 'Indore', latitude: 22.72, longitude: 75.858 },
  { name: 'Patna', latitude: 25.594, longitude: 85.137 },
  // Neighbours with a metro, so a visitor there is not sent to an Indian city's.
  { name: 'Lahore', latitude: 31.52, longitude: 74.358 },
  { name: 'Dhaka', latitude: 23.81, longitude: 90.412 },
];

/** A metro city this far from you is "another city", not your own (Gurugram is Delhi's). */
const OTHER_CITY_KM = 40;
/** Past this, "the next city's metro" is a different country's: not worth a lookup. */
const NEXT_CITY_MAX_KM = 1500;

/** True when a listed metro city is within OTHER_CITY_KM: the stations near you are likely metro stations. */
export const inMetroCity = (here: {
  latitude: number;
  longitude: number;
}): boolean => METRO_CITIES.some((c) => distanceKm(here, c) <= OTHER_CITY_KM);

/** The nearest metro city that is not the one you are in, or null when none is close enough to matter. */
export function nextMetroCity(here: {
  latitude: number;
  longitude: number;
}): { name: string; latitude: number; longitude: number } | null {
  let best: (typeof METRO_CITIES)[number] | null = null;
  let bestKm = NEXT_CITY_MAX_KM;
  for (const city of METRO_CITIES) {
    const d = distanceKm(here, city);
    if (d > OTHER_CITY_KM && d <= bestKm) {
      best = city;
      bestKm = d;
    }
  }
  return best;
}
