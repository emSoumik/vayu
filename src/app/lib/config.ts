/** The owner's live settings, from /api/config. Never blocks the app: a slow or missing answer falls back to the last good copy, then to the defaults. */
import {
  DEFAULT_SETTINGS,
  parseSettings,
  publicConfig,
  type PublicConfig,
} from '../../shared/control';

const STORAGE_KEY = 'vayu.config';
const FRESH_MS = 60_000;
const TIMEOUT_MS = 2_000;

let memory: { at: number; value: PublicConfig } | null = null;
let inflight: Promise<PublicConfig> | null = null;

/** Validates anything into a PublicConfig by going through the same parser the server uses. */
function parsePublic(raw: unknown): PublicConfig {
  return publicConfig(parseSettings(raw));
}

function readStored(): PublicConfig | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parsePublic(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeStored(value: PublicConfig) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* storage may be full or blocked */
  }
}

/** What is known right now without waiting: memory, then the last good copy, else null. */
export function peekConfig(): PublicConfig | null {
  return memory?.value ?? readStored();
}

async function fetchConfig(): Promise<PublicConfig> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/config', { signal: controller.signal });
    if (!res.ok) throw new Error('config unavailable');
    const value = parsePublic(await res.json());
    memory = { at: Date.now(), value };
    writeStored(value);
    return value;
  } catch {
    // Keep what we had; do not re-ask for a minute either.
    const value =
      memory?.value ?? readStored() ?? publicConfig(DEFAULT_SETTINGS);
    memory = { at: Date.now(), value };
    return value;
  } finally {
    clearTimeout(timer);
  }
}

export function getConfig(): Promise<PublicConfig> {
  if (memory && Date.now() - memory.at < FRESH_MS)
    return Promise.resolve(memory.value);
  inflight ??= fetchConfig().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** For tests. */
export function resetConfigForTests() {
  memory = null;
  inflight = null;
}
