import { useCallback, useSyncExternalStore } from 'react';
import { readStorage, writeStorage } from '../lib/storage';

export const PROFILE_NAME_KEY = 'vayu.profileName';
export const DEFAULT_PROFILE_NAME = 'You';
const MAX_NAME_LENGTH = 40;
const CHANGE_EVENT = 'vayu:profile-name';

/** Trims, collapses whitespace and caps the length; an empty name falls back to the default. */
export function normaliseProfileName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_PROFILE_NAME;
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
}

function firstLetter(word: string): string {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    const first = segmenter.segment(word)[Symbol.iterator]().next();
    if (!first.done) return first.value.segment;
  }
  return Array.from(word)[0] ?? '';
}

/** Avatar initials: first letters of the first and last word, upper-cased. One word gives one letter. */
export function initials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+/u, ''))
    .filter(Boolean);
  if (words.length === 0)
    return firstLetter(DEFAULT_PROFILE_NAME).toUpperCase();
  const letters =
    words.length === 1
      ? firstLetter(words[0])
      : firstLetter(words[0]) + firstLetter(words[words.length - 1]);
  return letters.toLocaleUpperCase();
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

const readName = () =>
  readStorage<string>(
    PROFILE_NAME_KEY,
    DEFAULT_PROFILE_NAME,
    normaliseProfileName,
  );

/** Display name kept on this device only; every consumer updates when it changes. */
export function useProfileName() {
  const name = useSyncExternalStore(
    subscribe,
    readName,
    () => DEFAULT_PROFILE_NAME,
  );
  const setName = useCallback((next: string) => {
    writeStorage(PROFILE_NAME_KEY, normaliseProfileName(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return { name, setName, initials: initials(name) };
}
