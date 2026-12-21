import { useCallback, useSyncExternalStore } from 'react';
import { writeStorage } from '../lib/storage';

export const PROFILE_NAME_KEY = 'vayu.profileName';
export const DEFAULT_PROFILE_NAME = 'You';
const MAX_NAME_LENGTH = 40;
const CHANGE_EVENT = 'vayu:profile-name';

const GRAPHEME_SEGMENTER =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/** Trims, collapses whitespace and caps the length; an empty name falls back to the default. */
export function normaliseProfileName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_PROFILE_NAME;
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
}

function firstLetter(word: string): string {
  if (GRAPHEME_SEGMENTER) {
    const first = GRAPHEME_SEGMENTER.segment(word)[Symbol.iterator]().next();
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

const listeners = new Set<() => void>();
let bound = false;
const notifyAll = () => listeners.forEach((fn) => fn());

function subscribe(onChange: () => void) {
  if (!bound && typeof window !== 'undefined') {
    bound = true;
    window.addEventListener(CHANGE_EVENT, notifyAll);
    window.addEventListener('storage', notifyAll);
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (bound && listeners.size === 0 && typeof window !== 'undefined') {
      bound = false;
      window.removeEventListener(CHANGE_EVENT, notifyAll);
      window.removeEventListener('storage', notifyAll);
    }
  };
}

let lastRaw: string | null | undefined;
let lastName = DEFAULT_PROFILE_NAME;
let lastInitials = initials(DEFAULT_PROFILE_NAME);

const readName = () => {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PROFILE_NAME_KEY);
  } catch {
    raw = null;
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastName = raw == null ? DEFAULT_PROFILE_NAME : normaliseProfileName(raw);
    lastInitials = initials(lastName);
  }
  return lastName;
};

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
  return {
    name,
    setName,
    initials: name === lastName ? lastInitials : initials(name),
  };
}
