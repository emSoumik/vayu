import { useState } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { ToastHost, type ToastSpec } from './Toast';

function Host({
  first,
  second,
}: {
  first?: Partial<ToastSpec>;
  second?: Partial<ToastSpec>;
}) {
  const [toast, setToast] = useState<ToastSpec | null>(null);
  return (
    <LanguageProvider>
      <button
        type="button"
        onClick={() =>
          setToast({
            id: 1,
            message: 'First saved',
            actionLabel: 'Undo',
            ...first,
          })
        }
      >
        show first
      </button>
      <button
        type="button"
        onClick={() => setToast({ id: 2, message: 'Second saved', ...second })}
      >
        show second
      </button>
      <ToastHost
        toast={toast}
        framed
        onDismiss={(id) => setToast((cur) => (cur?.id === id ? null : cur))}
      />
    </LanguageProvider>
  );
}

const pill = (text: string) =>
  screen.getByText(text).parentElement as HTMLElement;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('Toast', () => {
  afterEach(cleanup);

  it('keeps one polite live region mounted and swaps the message into it', async () => {
    const user = userEvent.setup();
    render(<Host />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();

    await user.click(screen.getByRole('button', { name: 'show first' }));
    expect(await within(region).findByText('First saved')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBe(region);
  });

  it('runs its action once and then goes away', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Host first={{ onAction }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
    );
  });

  it('shows a countdown line and dismisses itself when the time is up', async () => {
    const user = userEvent.setup();
    render(<Host first={{ duration: 150 }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    const message = await screen.findByText('First saved');
    expect(
      message.parentElement?.querySelector('[data-toast-countdown]'),
    ).toHaveAttribute('aria-hidden', 'true');
    await waitFor(
      () => expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
      { timeout: 2000 },
    );
  });

  it('holds the clock while it is pressed and resumes where it was', async () => {
    const user = userEvent.setup();
    render(<Host first={{ duration: 400 }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    await screen.findByText('First saved');

    fireEvent.pointerDown(pill('First saved'));
    await sleep(900); // more than twice its time: it must still be here
    expect(screen.getByText('First saved')).toBeInTheDocument();

    fireEvent.pointerUp(pill('First saved'));
    await waitFor(
      () => expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
      { timeout: 2000 },
    );
  });

  it('holds the clock while it has focus', async () => {
    const user = userEvent.setup();
    render(<Host first={{ duration: 300 }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    const undo = await screen.findByRole('button', { name: 'Undo' });
    act(() => undo.focus());
    await sleep(700);
    expect(screen.getByText('First saved')).toBeInTheDocument();
    act(() => undo.blur());
    await waitFor(
      () => expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
      { timeout: 2000 },
    );
  });

  it('is replaced by a newer toast: one message at a time, and the new one gets its own full time', async () => {
    const user = userEvent.setup();
    render(<Host first={{ duration: 5000 }} second={{ duration: 5000 }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    await screen.findByText('First saved');
    await user.click(screen.getByRole('button', { name: 'show second' }));
    expect(await screen.findByText('Second saved')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole('status')).getAllByText(/saved$/),
    ).toHaveLength(1);
    // No action was given: no button.
    expect(
      screen.queryByRole('button', { name: 'Undo' }),
    ).not.toBeInTheDocument();
  });

  it('pauses the countdown while the document is hidden and resumes when visible again', async () => {
    const user = userEvent.setup();
    render(<Host first={{ duration: 300 }} />);
    await user.click(screen.getByRole('button', { name: 'show first' }));
    await screen.findByText('First saved');

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => true,
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(600);
    expect(screen.getByText('First saved')).toBeInTheDocument();

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(
      () => expect(screen.queryByText('First saved')).not.toBeInTheDocument(),
      { timeout: 2000 },
    );
  });
});
