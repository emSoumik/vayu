import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { ConnectivityBanner } from './ConnectivityBanner';

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  });
}

afterEach(() => setOnline(true));

describe('ConnectivityBanner', () => {
  it('renders nothing while online', () => {
    setOnline(true);
    render(
      <LanguageProvider>
        <ConnectivityBanner />
      </LanguageProvider>,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('announces the offline fallback and does not claim live data', () => {
    setOnline(false);
    render(
      <LanguageProvider>
        <ConnectivityBanner />
      </LanguageProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'You’re offline. Showing saved or demo data.',
    );
  });

  it('appears when the browser goes offline and calls onReconnect when it returns', () => {
    setOnline(true);
    const onReconnect = vi.fn();
    render(
      <LanguageProvider>
        <ConnectivityBanner onReconnect={onReconnect} />
      </LanguageProvider>,
    );
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    onReconnect.mockClear();
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(onReconnect).toHaveBeenCalled();
  });
});
