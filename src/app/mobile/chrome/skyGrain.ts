/** The sky's film grain: a 64px tile of white noise (mean alpha 0.5), drawn once. Null where there is no canvas (tests). */
let cachedGrainUrl: string | null | undefined;
export function getGrainUrl(): string | null {
  if (cachedGrainUrl !== undefined) return cachedGrainUrl;
  if (
    typeof document === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    cachedGrainUrl = null;
    return null;
  }
  try {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cachedGrainUrl = null;
      return null;
    }
    const img = ctx.createImageData(size, size);
    let seed = 0x9e3779b9;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = (seed >>> 24) & 255;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = v;
    }
    ctx.putImageData(img, 0, 0);
    cachedGrainUrl = canvas.toDataURL('image/png');
  } catch {
    cachedGrainUrl = null;
  }
  return cachedGrainUrl;
}
