import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallPrompt } from './InstallPrompt';

type InstallEvent = Event & {
  prompt: ReturnType<typeof vi.fn>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const desktopUserAgent =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const iosSafariUserAgent =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function setBrowser({ userAgent = desktopUserAgent, standalone = false } = {}) {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    value: userAgent,
  });
  Object.defineProperty(window.navigator, 'maxTouchPoints', {
    configurable: true,
    value: 0,
  });
  Object.defineProperty(window.navigator, 'standalone', {
    configurable: true,
    value: standalone,
  });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockReturnValue({
      matches: standalone,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  });
}

function dispatchBeforeInstallPrompt(
  outcome: 'accepted' | 'dismissed' = 'dismissed',
) {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = new Event('beforeinstallprompt', {
    cancelable: true,
  }) as InstallEvent;
  event.prompt = prompt;
  event.userChoice = Promise.resolve({ outcome, platform: 'web' });
  fireEvent(window, event);
  return { event, prompt };
}

afterEach(() => {
  window.localStorage.clear();
  setBrowser();
  vi.restoreAllMocks();
});

describe('InstallPrompt', () => {
  it('uses the browser-provided Chromium install prompt when available', async () => {
    setBrowser();
    const user = userEvent.setup();
    render(<InstallPrompt />);

    const { event, prompt } = dispatchBeforeInstallPrompt('accepted');
    expect(event.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Install Vayu' }));
    expect(prompt).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Install Vayu' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('shows Safari-specific Add to Home Screen guidance on iOS before standalone mode', () => {
    setBrowser({ userAgent: iosSafariUserAgent });
    render(<InstallPrompt />);

    expect(
      screen.getByLabelText('Add Vāyu to your Home Screen'),
    ).toHaveTextContent('In Safari, tap Share, then Add to Home Screen.');
    expect(
      screen.queryByRole('button', { name: 'Install Vayu' }),
    ).not.toBeInTheDocument();
  });

  it('hides iOS guidance once the app is running standalone', () => {
    setBrowser({ userAgent: iosSafariUserAgent, standalone: true });
    render(<InstallPrompt />);

    expect(
      screen.queryByLabelText('Add Vāyu to your Home Screen'),
    ).not.toBeInTheDocument();
  });

  it('clears the deferred browser prompt and calls onInstalled after installation', async () => {
    setBrowser();
    const onInstalled = vi.fn();
    render(<InstallPrompt onInstalled={onInstalled} />);

    dispatchBeforeInstallPrompt();
    expect(
      screen.getByRole('button', { name: 'Install Vayu' }),
    ).toBeInTheDocument();

    fireEvent(window, new Event('appinstalled'));
    expect(onInstalled).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Install Vayu' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('stays hidden after the install tip is dismissed', async () => {
    setBrowser();
    const user = userEvent.setup();
    render(<InstallPrompt />);
    dispatchBeforeInstallPrompt();

    await user.click(
      screen.getByRole('button', { name: 'Dismiss install tip' }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Install Vayu' }),
      ).not.toBeInTheDocument(),
    );
    expect(window.localStorage.getItem('vayu.installDismissed')).toBe('true');
  });
});
