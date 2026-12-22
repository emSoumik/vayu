/**
 * The place geocoder only matches whole names it has on file, and for Hindi it knows few spellings
 * (Bengaluru is "बंगलौर", Mumbai is "मुम्बई"). This short list of well-known Indian cities lets a
 * Devanagari spelling resolve to the English name, which the geocoder always understands. It is only a fallback:
 * a spelling the geocoder already knows never comes here.
 */
const CITIES: [english: string, spellings: string[]][] = [
  ['Mumbai', ['मुंबई', 'मुम्बई', 'बंबई']],
  ['Delhi', ['दिल्ली']],
  ['New Delhi', ['नई दिल्ली']],
  ['Bengaluru', ['बेंगलुरु', 'बेंगलुरू', 'बैंगलोर', 'बेंगलोर', 'बंगलौर', 'बंगलुरु']],
  ['Hyderabad', ['हैदराबाद']],
  ['Ahmedabad', ['अहमदाबाद']],
  ['Chennai', ['चेन्नई', 'मद्रास']],
  ['Kolkata', ['कोलकाता', 'कलकत्ता']],
  ['Pune', ['पुणे', 'पूना']],
  ['Jaipur', ['जयपुर']],
  ['Surat', ['सूरत']],
  ['Lucknow', ['लखनऊ']],
  ['Kanpur', ['कानपुर']],
  ['Nagpur', ['नागपुर']],
  ['Indore', ['इंदौर']],
  ['Thane', ['ठाणे']],
  ['Bhopal', ['भोपाल']],
  ['Visakhapatnam', ['विशाखापत्तनम', 'विशाखापट्टनम']],
  ['Patna', ['पटना']],
  ['Vadodara', ['वडोदरा', 'बड़ौदा']],
  ['Ghaziabad', ['गाजियाबाद', 'ग़ाज़ियाबाद']],
  ['Ludhiana', ['लुधियाना']],
  ['Agra', ['आगरा']],
  ['Nashik', ['नासिक', 'नाशिक']],
  ['Faridabad', ['फरीदाबाद']],
  ['Meerut', ['मेरठ']],
  ['Rajkot', ['राजकोट']],
  ['Varanasi', ['वाराणसी', 'बनारस']],
  ['Srinagar', ['श्रीनगर']],
  ['Aurangabad', ['औरंगाबाद']],
  ['Prayagraj', ['प्रयागराज', 'इलाहाबाद']],
  ['Ranchi', ['रांची']],
  ['Coimbatore', ['कोयंबटूर', 'कोयम्बटूर']],
  ['Jabalpur', ['जबलपुर']],
  ['Gwalior', ['ग्वालियर']],
  ['Vijayawada', ['विजयवाड़ा', 'विजयवाडा']],
  ['Jodhpur', ['जोधपुर']],
  ['Madurai', ['मदुरै', 'मदुरई']],
  ['Raipur', ['रायपुर']],
  ['Kota', ['कोटा']],
  ['Chandigarh', ['चंडीगढ़', 'चण्डीगढ़']],
  ['Guwahati', ['गुवाहाटी']],
  ['Solapur', ['सोलापुर']],
  ['Hubballi', ['हुबली', 'हुब्बल्ली']],
  ['Tiruchirappalli', ['तिरुचिरापल्ली', 'तिरुचिरापल्लि']],
  ['Bhubaneswar', ['भुवनेश्वर']],
  ['Mysuru', ['मैसूर', 'मैसूरु']],
  ['Kochi', ['कोच्चि', 'कोचीन']],
  ['Thiruvananthapuram', ['तिरुवनंतपुरम', 'त्रिवेंद्रम']],
  ['Amritsar', ['अमृतसर']],
  ['Dehradun', ['देहरादून']],
  ['Jamshedpur', ['जमशेदपुर']],
  ['Ajmer', ['अजमेर']],
  ['Udaipur', ['उदयपुर']],
  ['Mangaluru', ['मंगलुरु', 'मैंगलोर', 'मंगलौर']],
  ['Belagavi', ['बेलगावी', 'बेलगाम']],
  ['Kalaburagi', ['कलबुर्गी', 'कलबुरगी', 'गुलबर्गा']],
  ['Shivamogga', ['शिवमोग्गा']],
  ['Davanagere', ['दावणगेरे']],
  ['Ballari', ['बल्लारी']],
  ['Vijayapura', ['विजयपुरा']],
  ['Dharwad', ['धारवाड़']],
  ['Udupi', ['उडुपी']],
  ['Tumakuru', ['तुमकुरु']],
  ['Hassan', ['हासन']],
  ['Mandya', ['मांड्या']],
  ['Shimla', ['शिमला']],
  ['Panaji', ['पणजी']],
  ['Noida', ['नोएडा']],
  ['Gurugram', ['गुरुग्राम', 'गुड़गांव']],
  ['Puducherry', ['पुडुचेरी', 'पांडिचेरी']],
  ['Tirupati', ['तिरुपति']],
  ['Kozhikode', ['कोझिकोड', 'कालीकट']],
];

/**
 * Makes two spellings of the same name compare equal: drops joiners and nukta, folds long vowels to short
 * (बेंगलुरु / बेंगलूरु) and chandrabindu to anusvara.
 */
const FOLD: Record<string, string> = {
  'ी': 'ि', // ी -> ि
  'ू': 'ु', // ू -> ु
  ई: 'इ', // ई -> इ
  ऊ: 'उ', // ऊ -> उ
  'ँ': 'ं', // ँ -> ं
};

export function foldIndic(value: string): string {
  // Strip ZWNJ/ZWJ/nukta, then fold long vowels per code point (a regex class with combining marks trips no-misleading-character-class).
  return Array.from(
    value.normalize('NFC').replace(/\u200c|\u200d|\u093c/g, ''),
    (c) => FOLD[c] ?? c,
  )
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Old English names people and OSM still use for a few of the cities above. */
const OLD_NAMES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bombay: 'Mumbai',
  madras: 'Chennai',
  calcutta: 'Kolkata',
  mysore: 'Mysuru',
  poona: 'Pune',
  hubli: 'Hubballi',
  trivandrum: 'Thiruvananthapuram',
  cochin: 'Kochi',
  allahabad: 'Prayagraj',
  baroda: 'Vadodara',
  trichy: 'Tiruchirappalli',
};
const ENGLISH = new Map(
  CITIES.map(([english]) => [english.toLowerCase(), english]),
);

/** The current English name of a well-known Indian city ("Bangalore" -> "Bengaluru"), or undefined for anywhere else. */
export function knownIndianCity(name: string): string | undefined {
  const key = name.trim().toLowerCase();
  return ENGLISH.get(key) ?? OLD_NAMES[key];
}

const INDEX = CITIES.map(([english, spellings]) => ({
  english,
  keys: spellings.map(foldIndic),
}));

/** English names to search for a Devanagari query: whole-name matches first, then names that start with it (so typing works). At most two. */
export function aliasQueries(query: string): string[] {
  const key = foldIndic(query);
  if (key.length < 2) return [];
  const exact: string[] = [];
  const prefix: string[] = [];
  for (const { english, keys } of INDEX) {
    if (keys.includes(key)) exact.push(english);
    else if (keys.some((k) => k.startsWith(key))) prefix.push(english);
  }
  return [...exact, ...prefix].slice(0, 2);
}
