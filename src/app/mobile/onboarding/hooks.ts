/** Layout hooks for the first-run flow. */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

/** Live content-box size of an element. */
export function useBox(ref: RefObject<HTMLElement | null>) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setBox({
        w: Math.round(e.contentRect.width),
        h: Math.round(e.contentRect.height),
      }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

/** Height of the part of the shell the user can actually see: the shell box, or the visual viewport when the on-screen keyboard shrinks it (iOS does not resize the layout viewport). */
/** A text field has focus, so a software keyboard may be up. */
function editing() {
  const el = document.activeElement;
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || el.matches('input, textarea, select'))
  );
}

export function useVisibleHeight(ref: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<{ h: number | null; keyboard: boolean }>({
    h: null,
    keyboard: false,
  });
  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    let box = 0;
    const apply = () => {
      const vv = window.visualViewport;
      const vvh = vv?.height ?? 0;
      const scale = vv?.scale ?? 1;
      const h = vvh > 0 && box > 0 ? Math.min(vvh, box) : vvh || box;
      if (h > 0) {
        setState({
          h: Math.round(h),
          // A short visible area alone isn't a keyboard: a framed phone in a short desktop window is taller than the window too.
          keyboard:
            editing() && scale <= 1.05 && box > 0 && vvh > 0 && vvh < box - 120,
        });
      }
    };
    const ro = new ResizeObserver(([e]) => {
      box = e.contentRect.height;
      apply();
    });
    ro.observe(host);
    window.visualViewport?.addEventListener('resize', apply);
    window.visualViewport?.addEventListener('scroll', apply);
    return () => {
      ro.disconnect();
      window.visualViewport?.removeEventListener('resize', apply);
      window.visualViewport?.removeEventListener('scroll', apply);
    };
  }, [ref]);
  return state;
}

/** True once content is taller than its scroller and not yet scrolled to the end (drives the bottom fade). */
export function useScrollHint(
  ref: RefObject<HTMLElement | null>,
  deps: unknown[],
) {
  const [more, setMore] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () =>
      setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 6);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(check);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    check();
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps]);
  return more;
}

/**
 * Whether an element's content is taller than the element. A step whose content fits must not be a scroller at all: iOS lets any
 * overflow:auto box that overflows by a pixel rubber-band under the finger, so a step that has nothing to scroll would float and drag around.
 */
export function useOverflows(ref: RefObject<HTMLElement | null>) {
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight - el.clientHeight > 1);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    check();
    return () => ro.disconnect();
  }, [ref]);
  return overflows;
}
