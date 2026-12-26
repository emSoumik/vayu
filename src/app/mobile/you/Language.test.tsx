import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageProvider } from '../../context/LanguageContext';
import { resetPackCacheForTests, saveInstalledPack } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import { LanguageManagerSheet, LanguageSection } from './Language';

describe('You > Language', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPackCacheForTests();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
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

  it('renders LanguageSection with pill chips and grouped Regional Indian + World catalogs inside the sheet', async () => {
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
});
