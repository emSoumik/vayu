/**
 * The place geocoder only matches whole names it has on file, and for Hindi and Kannada it knows few spellings
 * (Bengaluru is "बंगलौर", Mumbai is "मुम्बई"). This short list of well-known Indian cities lets a Devanagari or
 * Kannada spelling resolve to the English name, which the geocoder always understands. It is only a fallback:
 * a spelling the geocoder already knows never comes here.
 */
const CITIES: [english: string, spellings: string[]][] = [
  ['Mumbai', ['मुंबई', 'मुम्बई', 'बंबई', 'ಮುಂಬೈ', 'ಮುಂಬಯಿ']],
  ['Delhi', ['दिल्ली', 'ದೆಹಲಿ', 'ದಿಲ್ಲಿ']],
  ['New Delhi', ['नई दिल्ली', 'ನವದೆಹಲಿ']],
  [
    'Bengaluru',
    [
      'बेंगलुरु',
      'बेंगलुरू',
      'बैंगलोर',
      'बेंगलोर',
      'बंगलौर',
      'बंगलुरु',
      'ಬೆಂಗಳೂರು',
      'ಬೆಂಗಳುರು',
      'ಬ್ಯಾಂಗಲೋರ್',
    ],
  ],
  ['Hyderabad', ['हैदराबाद', 'ಹೈದರಾಬಾದ್', 'ಹೈದರಾಬಾದು']],
  ['Ahmedabad', ['अहमदाबाद', 'ಅಹಮದಾಬಾದ್']],
  ['Chennai', ['चेन्नई', 'मद्रास', 'ಚೆನ್ನೈ']],
  ['Kolkata', ['कोलकाता', 'कलकत्ता', 'ಕೋಲ್ಕತ್ತಾ', 'ಕೋಲ್ಕತಾ']],
  ['Pune', ['पुणे', 'पूना', 'ಪುಣೆ']],
  ['Jaipur', ['जयपुर', 'ಜೈಪುರ']],
  ['Surat', ['सूरत', 'ಸೂರತ್']],
  ['Lucknow', ['लखनऊ', 'ಲಕ್ನೋ']],
  ['Kanpur', ['कानपुर', 'ಕಾನ್ಪುರ']],
  ['Nagpur', ['नागपुर', 'ನಾಗಪುರ', 'ನಾಗ್ಪುರ']],
  ['Indore', ['इंदौर', 'ಇಂದೋರ್']],
  ['Thane', ['ठाणे', 'ಠಾಣೆ']],
  ['Bhopal', ['भोपाल', 'ಭೋಪಾಲ್']],
  ['Visakhapatnam', ['विशाखापत्तनम', 'विशाखापट्टनम', 'ವಿಶಾಖಪಟ್ಟಣಂ']],
  ['Patna', ['पटना', 'ಪಾಟ್ನಾ']],
  ['Vadodara', ['वडोदरा', 'बड़ौदा', 'ವಡೋದರ']],
  ['Ghaziabad', ['गाजियाबाद', 'ग़ाज़ियाबाद', 'ಗಾಜಿಯಾಬಾದ್']],
  ['Ludhiana', ['लुधियाना', 'ಲುಧಿಯಾನ']],
  ['Agra', ['आगरा', 'ಆಗ್ರಾ']],
  ['Nashik', ['नासिक', 'नाशिक', 'ನಾಶಿಕ್']],
  ['Faridabad', ['फरीदाबाद', 'ಫರೀದಾಬಾದ್']],
  ['Meerut', ['मेरठ', 'ಮೀರತ್']],
  ['Rajkot', ['राजकोट', 'ರಾಜ್‌ಕೋಟ್']],
  ['Varanasi', ['वाराणसी', 'बनारस', 'ವಾರಾಣಸಿ']],
  ['Srinagar', ['श्रीनगर', 'ಶ್ರೀನಗರ']],
  ['Aurangabad', ['औरंगाबाद', 'ಔರಂಗಾಬಾದ್']],
  ['Prayagraj', ['प्रयागराज', 'इलाहाबाद', 'ಪ್ರಯಾಗ್‌ರಾಜ್']],
  ['Ranchi', ['रांची', 'ರಾಂಚಿ']],
  ['Coimbatore', ['कोयंबटूर', 'कोयम्बटूर', 'ಕೊಯಮತ್ತೂರು']],
  ['Jabalpur', ['जबलपुर', 'ಜಬಲ್‌ಪುರ']],
  ['Gwalior', ['ग्वालियर', 'ಗ್ವಾಲಿಯರ್']],
  ['Vijayawada', ['विजयवाड़ा', 'विजयवाडा', 'ವಿಜಯವಾಡ']],
  ['Jodhpur', ['जोधपुर', 'ಜೋಧಪುರ']],
  ['Madurai', ['मदुरै', 'मदुरई', 'ಮಧುರೈ']],
  ['Raipur', ['रायपुर', 'ರಾಯಪುರ']],
  ['Kota', ['कोटा', 'ಕೋಟಾ']],
  ['Chandigarh', ['चंडीगढ़', 'चण्डीगढ़', 'ಚಂಡೀಗಢ']],
  ['Guwahati', ['गुवाहाटी', 'ಗುವಾಹಟಿ']],
  ['Solapur', ['सोलापुर', 'ಸೋಲಾಪುರ']],
  ['Hubballi', ['हुबली', 'हुब्बल्ली', 'ಹುಬ್ಬಳ್ಳಿ']],
  ['Tiruchirappalli', ['तिरुचिरापल्ली', 'तिरुचिरापल्लि', 'ತಿರುಚಿರಾಪಳ್ಳಿ']],
  ['Bhubaneswar', ['भुवनेश्वर', 'ಭುವನೇಶ್ವರ']],
  ['Mysuru', ['मैसूर', 'मैसूरु', 'ಮೈಸೂರು']],
  ['Kochi', ['कोच्चि', 'कोचीन', 'ಕೊಚ್ಚಿ']],
  ['Thiruvananthapuram', ['तिरुवनंतपुरम', 'त्रिवेंद्रम', 'ತಿರುವನಂತಪುರಂ', 'ತಿರುವನಂತಪುರ']],
  ['Amritsar', ['अमृतसर', 'ಅಮೃತಸರ']],
  ['Dehradun', ['देहरादून', 'ಡೆಹ್ರಾಡೂನ್']],
  ['Jamshedpur', ['जमशेदपुर', 'ಜಮ್ಶೆಡ್‌ಪುರ']],
  ['Ajmer', ['अजमेर', 'ಅಜ್ಮೀರ್']],
  ['Udaipur', ['उदयपुर', 'ಉದಯಪುರ']],
  ['Mangaluru', ['मंगलुरु', 'मैंगलोर', 'मंगलौर', 'ಮಂಗಳೂರು']],
  ['Belagavi', ['बेलगावी', 'बेलगाम', 'ಬೆಳಗಾವಿ']],
  ['Kalaburagi', ['कलबुर्गी', 'कलबुरगी', 'गुलबर्गा', 'ಕಲಬುರಗಿ', 'ಗುಲ್ಬರ್ಗ']],
  ['Shivamogga', ['शिवमोग्गा', 'ಶಿವಮೊಗ್ಗ']],
  ['Davanagere', ['दावणगेरे', 'ದಾವಣಗೆರೆ']],
  ['Ballari', ['बल्लारी', 'ಬಳ್ಳಾರಿ']],
  ['Vijayapura', ['विजयपुरा', 'ವಿಜಯಪುರ']],
  ['Dharwad', ['धारवाड़', 'ಧಾರವಾಡ']],
  ['Udupi', ['उडुपी', 'ಉಡುಪಿ']],
  ['Tumakuru', ['तुमकुरु', 'ತುಮಕೂರು']],
  ['Hassan', ['हासन', 'ಹಾಸನ']],
  ['Mandya', ['मांड्या', 'ಮಂಡ್ಯ']],
  ['Shimla', ['शिमला', 'ಶಿಮ್ಲಾ']],
  ['Panaji', ['पणजी', 'ಪಣಜಿ']],
  ['Noida', ['नोएडा', 'ನೋಯ್ಡಾ']],
  ['Gurugram', ['गुरुग्राम', 'गुड़गांव', 'ಗುರುಗ್ರಾಮ']],
  ['Puducherry', ['पुडुचेरी', 'पांडिचेरी', 'ಪುದುಚೇರಿ']],
  ['Tirupati', ['तिरुपति', 'ತಿರುಪತಿ']],
  ['Kozhikode', ['कोझिकोड', 'कालीकट', 'ಕೋಝಿಕ್ಕೋಡ್']],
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
  'ೀ': 'ಿ', // ೀ -> ಿ
  'ೂ': 'ು', // ೂ -> ು
  'ೇ': 'ೆ', // ೇ -> ೆ
  'ೋ': 'ೊ', // ೋ -> ೊ
  ಈ: 'ಇ', // ಈ -> ಇ
  ಊ: 'ಉ', // ಊ -> ಉ
  ಏ: 'ಎ', // ಏ -> ಎ
  ಓ: 'ಒ', // ಓ -> ಒ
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

/** English names to search for a Devanagari or Kannada query: whole-name matches first, then names that start with it (so typing works). At most two. */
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
