/**
 * Zero-LLM idiom normalizer applied only to English input sent into lightweight MT fallback.
 * Rewrites English idioms that machine translators mangle literally (e.g. "crisp air" -> "crunchy air",
 * "crack a window" -> "break a window") while leaving all placeholder tokens ([[0]], [[1]]) intact.
 */

const IDIOM_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bCrisp, clear air\b/g, 'Very fresh, clear air'],
  [/\bUnusually crisp air\b/g, 'Unusually fresh air'],
  [/\bStaying crisp\b/g, 'Staying fresh'],
  [/\bwas crisp\b/g, 'was very fresh'],
  [/\bcrisp air\b/gi, 'fresh air'],
  [/\bless crisp\b/gi, 'less fresh'],
  [/\bFresh as it gets\b/g, 'Exceptionally fresh air'],
  [/\bWide-open, fresh air\b/g, 'Very open, fresh air'],
  [/\bcrack a window\b/gi, 'open a window slightly'],
  [/\bA touch of haze\b/g, 'Light haze'],
  [/\bwith a touch of haze\b/gi, 'with light haze'],
  [/\bEasy breathing\b/g, 'Comfortable air to breathe'],
  [/\bEasy does it\b/g, 'Take it easy'],
  [/\btake outdoor effort easy\b/gi, 'limit heavy outdoor activity'],
  [/\bA heavy stretch of air\b/g, 'Heavy air'],
  [/\bA gentler stretch of air\b/g, 'Cleaner air'],
  [/\bA noticeably fresh stretch\b/g, 'Noticeably fresh air'],
  [/\bA great stretch to be outside\b/g, 'A great time to be outside'],
  [/\bExpect ups and downs\b/g, 'Expect air quality to change'],
  [/\bAir will swing a bit\b/g, 'Air quality will vary'],
  [/\bA slight ozone bite\b/g, 'Slightly elevated ozone'],
  [/\bfeels sharp\b/gi, 'feels harsh'],
];

export function simplifyForMt(maskedText: string): string {
  let out = maskedText;
  for (const [pattern, replacement] of IDIOM_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const PLACEHOLDER_RE = /\{(\w+)\}/g;

/** Swaps `{name}` for `[[0]]`, which translators leave alone. */
export function protectPlaceholders(text: string): {
  masked: string;
  tokens: string[];
} {
  const tokens: string[] = [];
  const masked = text.replace(PLACEHOLDER_RE, (full) => {
    const idx = tokens.length;
    tokens.push(full);
    return `[[${idx}]]`;
  });
  return { masked, tokens };
}
