/** Two ways to tell the story, to compare on a device: `?story=travel` picks the lines whose words travel. Remembered until reload. Goes once one is chosen. */
import type { WordMotion } from './SettleWords';

export const STORY_MOTION: WordMotion =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('story') === 'travel'
    ? 'travel'
    : 'wave';
