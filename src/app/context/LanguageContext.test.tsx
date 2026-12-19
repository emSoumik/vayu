import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider, useLanguage } from './LanguageContext';
import { STORAGE_KEYS } from '../lib/storage';

function Harness() {
  const { lang, setLang } = useLanguage();

  return (
    <div>
      <p>{lang}</p>
      <button type="button" onClick={() => setLang('kannada')}>
        Kannada
      </button>
      <button type="button" onClick={() => setLang('hindi')}>
        Hindi
      </button>
    </div>
  );
}

describe('LanguageProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('hydrates from localStorage and persists updates', async () => {
    window.localStorage.setItem(STORAGE_KEYS.language, 'kannada'); // legacy value
    const user = userEvent.setup();

    render(
      <LanguageProvider>
        <Harness />
      </LanguageProvider>,
    );

    expect(screen.getByText('kn')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hindi' }));

    expect(screen.getByText('hi')).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEYS.language)).toBe('hi');
  });
});
