import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageProvider } from '../../context/LanguageContext';
import { BUILTIN_LANGS, type Lang } from '../../i18n/useI18n';
import { resetPackCacheForTests, saveInstalledPack } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import {
  LanguageGroup,
  LanguageManagerSheet,
  LanguageSection,
  type LangOption,
} from './Language';

const MORE: LangOption[] = [
  { code: 'mr' as Lang, native: 'मराठी', english: 'Marathi' },
  { code: 'fr' as Lang, native: 'Français', english: 'French' },
  { code: 'ta' as Lang, native: 'தமிழ்', english: 'Tamil' },
  { code: 'es' as Lang, native: 'Español', english: 'Spanish' },
  { code: 'bn' as Lang, native: 'বাংলা', english: 'Bengali' },
];

function renderGroup(langs?: readonly LangOption[]) {
  return render(
    <LanguageProvider>
      <LanguageGroup i={0} langs={langs} />
    </LanguageProvider>,
  );
}

describe('You > Language', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPackCacheForTests();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('lists English and Hindi as built-in defaults with English first, tagged Default, and no search field', () => {
    renderGroup();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(BUILTIN_LANGS.length);
    expect(radios[0]).toHaveTextContent('English');
    expect(radios[0]).toHaveTextContent('Default');
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    expect(radios[1]).toHaveTextContent('Hindi');
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('puts English first even when the list order differs', () => {
    renderGroup([BUILTIN_LANGS[1], BUILTIN_LANGS[0], MORE[0]]);
    expect(screen.getAllByRole('radio')[0]).toHaveTextContent('English');
  });

  it('selects a language on tap and moves the selection with the arrow keys', async () => {
    const user = userEvent.setup();
    renderGroup([...BUILTIN_LANGS, MORE[0]]);
    await user.click(screen.getByRole('radio', { name: /Hindi/ }));
    expect(screen.getByRole('radio', { name: /Hindi/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(
      screen.getByRole('radio', { name: /English|अंग्रेज़ी/ }),
    ).toHaveAttribute('aria-checked', 'false');
    screen.getByRole('radio', { name: /Hindi/ }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: /Marathi/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('adds no search field at six languages', () => {
    renderGroup([...BUILTIN_LANGS, ...MORE.slice(0, 4)]);
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('adds a search field above six languages that matches native name, English name and plain-letter spellings', async () => {
    const user = userEvent.setup();
    renderGroup([...BUILTIN_LANGS, ...MORE]);
    const box = screen.getByRole('searchbox', { name: 'Search languages' });
    expect(screen.getAllByRole('radio')).toHaveLength(7);

    await user.type(box, 'franc');
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByRole('radio')).toHaveTextContent('Français');

    await user.clear(box);
    await user.type(box, 'mara');
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByRole('radio')).toHaveTextContent('Marathi');

    await user.clear(box);
    await user.type(box, 'zzz');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getByText('No languages match')).toBeInTheDocument();

    await user.clear(box);
    expect(screen.getAllByRole('radio')).toHaveLength(7);
  });

  it('downloads, activates, updates, and removes additional language packs inside LanguageManagerSheet', async () => {
    const user = userEvent.setup();
    const catalog = getSourceCatalog();
    const packEntries: Record<string, string> = {};
    for (const text of catalog.uniqueTexts) packEntries[text] = `TA:${text}`;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/locales/ta.core.json')) {
          return new Response(
            JSON.stringify({
              code: 'ta',
              version: catalog.version,
              entries: packEntries,
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ error: 'Offline' }), {
          status: 503,
        });
      }),
    );

    render(
      <LanguageProvider>
        <LanguageManagerSheet open onClose={() => {}} />
      </LanguageProvider>,
    );

    const search = screen.getByRole('searchbox', { name: 'Search languages' });
    await user.type(search, 'tamil');
    await user.click(screen.getByRole('button', { name: 'Download Tamil' }));

    expect(
      await screen.findByRole('button', { name: /Remove Tamil/ }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('vayu.language')).toBe('ta');

    // Removing the active downloaded pack falls back cleanly to English.
    await user.click(screen.getByRole('button', { name: /Remove Tamil/ }));
    expect(window.localStorage.getItem('vayu.language')).toBe('en');
    expect(
      screen.getByRole('button', { name: 'Download Tamil' }),
    ).toBeInTheDocument();
  });

  it('surfaces an Update button when an installed pack is older than the current catalog', () => {
    saveInstalledPack({
      code: 'ja',
      version: 'stale-version',
      source: 'edge',
      updatedAt: '2026-12-01T00:00:00Z',
      entries: { Today: '今日' },
    });

    render(
      <LanguageProvider>
        <LanguageManagerSheet open onClose={() => {}} />
      </LanguageProvider>,
    );

    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Remove Japanese' }),
    ).toBeInTheDocument();
  });

  it('renders LanguageSection with rows and grouped Regional Indian + World catalogs inside the sheet', async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <LanguageSection i={1} />
      </LanguageProvider>,
    );

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveTextContent('English');
    expect(radios[1]).toHaveTextContent('हिन्दी');

    await user.click(screen.getByRole('button', { name: 'Add language' }));
    expect(screen.getByText('On this device')).toBeInTheDocument();
    expect(screen.getByText('Regional Indian')).toBeInTheDocument();
    expect(screen.getByText('World languages')).toBeInTheDocument();
  });

  it('says on its own row when a downloaded language has an update', () => {
    saveInstalledPack({
      code: 'ja',
      version: 'stale-version',
      source: 'edge',
      updatedAt: '2026-12-01T00:00:00Z',
      entries: { Today: '今日' },
    });
    render(
      <LanguageProvider>
        <LanguageSection i={1} />
      </LanguageProvider>,
    );
    expect(screen.getByRole('radio', { name: /Japanese/ })).toHaveTextContent(
      'Update available',
    );
  });
});
