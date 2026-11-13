import { useEffect, useState } from 'react';

export type View = 'phone' | 'watch';

/** `#/watch` (or the older `?view=watch`) opens the watch companion; everything else is the phone app. */
export function parseView(hash: string, search = ''): View {
  if (/^#\/?watch\/?$/i.test(hash)) return 'watch';
  if (new URLSearchParams(search).get('view') === 'watch') return 'watch';
  return 'phone';
}

/** Current view, kept in sync with back/forward and link clicks. */
export function useView(): View {
  const read = () => parseView(window.location.hash, window.location.search);
  const [view, setView] = useState<View>(read);
  useEffect(() => {
    const on = () => setView(read());
    window.addEventListener('hashchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('hashchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  return view;
}
