/** Onboarding step 2: English & Hindi ready immediately, device-language quick download when detected, and "+ Add language" for any additional local pack. */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronRight, Download, Globe } from 'lucide-react';
import { suggestedDownloadableLang } from '../../i18n/catalog';
import { translate, useI18n, type Lang } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { Card } from '../chrome/Ui';
import { ACCENT_TEXT } from '../you/YouParts';
import { YOU_COPY } from '../you/copy';
import { LanguageManagerSheet } from '../you/LanguageSheet';
import { FLAT } from '../you/surface';
import {
  DUR,
  EASE,
  PRESS,
  PRESS_T,
  RADIUS,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';
import { useOverflows } from './hooks';
import { StepHeader } from './parts';
import type { Tone } from './tone';

/** Row height the card is sized from (so the list scrolls instead of pushing the CTA away). */
const ROW = 72;

export function LanguageStep({
  tone,
  headingRef,
}: {
  tone: Tone;
  headingRef: (el: HTMLHeadingElement | null) => void;
  maxHeight?: number;
}) {
  const { s, lang, setLang, installedLangs, installedPacks, downloadLanguage } =
    useI18n();
  const t = useCopy(YOU_COPY);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const listScrolls = useOverflows(listRef);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const list = useMemo(
    () =>
      [...installedLangs].sort(
        (a, b) => Number(b.code === 'en') - Number(a.code === 'en'),
      ),
    [installedLangs],
  );
  const ghosts = useMemo(
    () =>
      list.map((l) => ({
        lang: l.code,
        text: translate(l.code, 'v3LangTitle'),
      })),
    [list],
  );

  const suggested = useMemo(() => {
    const hit = suggestedDownloadableLang();
    return hit && !installedPacks.some((p) => p.code === hit.code) ? hit : null;
  }, [installedPacks]);

  const key = (e: KeyboardEvent, i: number) => {
    const d =
      e.key === 'ArrowDown' || e.key === 'ArrowRight'
        ? 1
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
          ? -1
          : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + list.length) % list.length;
    setLang(list[n].code);
    refs.current[n]?.focus();
  };

  const quickDownload = async (code: Lang) => {
    setErr(null);
    setPct(5);
    try {
      await downloadLanguage(code, {
        onProgress: (p) => mountedRef.current && setPct(p),
      });
      if (!mountedRef.current) return;
      setPct(null);
      setLang(code);
    } catch {
      if (!mountedRef.current) return;
      setPct(null);
      setErr(t('langDownloadFailed'));
    }
  };

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <div style={{ flexShrink: 0 }}>
        <StepHeader
          title={s('v3LangTitle')}
          tone={tone}
          ghosts={ghosts}
          headingRef={headingRef}
        />
      </div>
      <Card
        style={{
          flex: '0 1 auto',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          marginTop: SP.xl,
          overflow: 'hidden',
          ...FLAT,
        }}
      >
        <div
          ref={listRef}
          className="app-scroll"
          data-scrolls={listScrolls ? 'true' : 'false'}
          onScroll={(e) => {
            if (e.currentTarget.scrollLeft !== 0)
              e.currentTarget.scrollLeft = 0;
          }}
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowX: 'hidden',
            overflowY: listScrolls ? 'auto' : 'hidden',
            overscrollBehaviorX: 'none',
            overscrollBehaviorY: 'contain',
            touchAction: 'pan-y pinch-zoom',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <div role="radiogroup" aria-label={s('v3LangTitle')}>
            {list.map((l, i) => {
              const on = lang === l.code;
              const code: Lang = l.code;
              return (
                <motion.button
                  key={code}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  className="app-focus-inset"
                  onClick={() => setLang(code)}
                  onKeyDown={(e) => key(e, i)}
                  whileTap={{ scale: PRESS }}
                  transition={PRESS_T}
                  style={{
                    position: 'relative',
                    width: '100%',
                    minHeight: ROW,
                    padding: `${SP.md}px ${SP.lg}px`,
                    border: 'none',
                    background: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: SP.md,
                    textAlign: 'start',
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                    WebkitTapHighlightColor: 'transparent',
                    borderRadius:
                      i === 0 ? `${RADIUS.card}px ${RADIUS.card}px 0 0` : 0,
                  }}
                >
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: SP.lg,
                        right: 0,
                        height: 1,
                        background: COLORS.hairline,
                      }}
                    />
                  )}
                  <span style={{ minWidth: 0 }}>
                    <span
                      lang={code}
                      style={{
                        ...bodyStyle(code, 20),
                        display: 'block',
                        fontWeight: 600,
                        lineHeight: code === 'en' ? 1.25 : 1.5,
                      }}
                    >
                      {l.native}
                    </span>
                    <span
                      style={{
                        ...bodyStyle('en', TYPE.caption),
                        display: 'block',
                        color: COLORS.ink2,
                      }}
                    >
                      {l.code === 'en' ? t('defaultTag') : l.english}
                    </span>
                  </span>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span
                        key="check"
                        aria-hidden="true"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          transition: { duration: DUR.swapIn, ease: EASE },
                        }}
                        exit={{
                          opacity: 0,
                          scale: 0.8,
                          transition: { duration: DUR.swapOut, ease: EASE },
                        }}
                        style={{ display: 'flex', flexShrink: 0 }}
                      >
                        <Check
                          size={22}
                          strokeWidth={2.25}
                          color={COLORS.accent}
                        />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>

          {suggested && (
            <div
              style={{
                position: 'relative',
                padding: `${SP.md}px ${SP.lg}px`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: SP.lg,
                  right: 0,
                  height: 1,
                  background: COLORS.hairline,
                }}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: SP.md,
                  minHeight: 48,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    lang={suggested.code}
                    style={{
                      ...bodyStyle(suggested.code, 18),
                      fontWeight: 600,
                      color: COLORS.ink,
                    }}
                  >
                    {suggested.native}
                  </div>
                  <div
                    style={{
                      ...bodyStyle(lang, TYPE.caption),
                      color: COLORS.ink2,
                    }}
                  >
                    {suggested.english} · {t('langSuggested')}
                  </div>
                </div>
                <motion.button
                  type="button"
                  disabled={pct != null}
                  onClick={() => void quickDownload(suggested.code)}
                  whileTap={pct != null ? undefined : { scale: PRESS }}
                  transition={PRESS_T}
                  className="app-focus"
                  style={{
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    minHeight: 44,
                    minWidth: 92,
                    padding: '0 14px',
                    borderRadius: 999,
                    border: 'none',
                    background: 'rgba(47,111,219,0.11)',
                    color: ACCENT_TEXT,
                    cursor: 'pointer',
                    fontVariantNumeric: 'tabular-nums',
                    ...bodyStyle(lang, TYPE.caption),
                    fontWeight: 600,
                  }}
                >
                  <Download size={13} aria-hidden="true" />
                  <span>
                    {pct != null
                      ? t('langDownloading', { pct })
                      : t('langDownload')}
                  </span>
                </motion.button>
              </div>
              {err && (
                <div
                  role="alert"
                  style={{ ...bodyStyle(lang, TYPE.caption), color: '#B3261E' }}
                >
                  {err}
                </div>
              )}
            </div>
          )}

          <motion.button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheetOpen(true)}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            className="app-focus-inset"
            style={{
              position: 'relative',
              width: '100%',
              minHeight: 62,
              padding: `${SP.md}px ${SP.lg}px`,
              border: 'none',
              background: 'rgba(16,22,43,0.02)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: SP.md,
              textAlign: 'start',
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              borderRadius: `0 0 ${RADIUS.card}px ${RADIUS.card}px`,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                left: SP.lg,
                right: 0,
                height: 1,
                background: COLORS.hairline,
              }}
            />
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: SP.sm,
                minWidth: 0,
              }}
            >
              <Globe
                size={18}
                strokeWidth={1.8}
                color={ACCENT_TEXT}
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              />
              <span style={{ minWidth: 0 }}>
                <span
                  style={{
                    ...bodyStyle(lang, TYPE.body),
                    display: 'block',
                    fontWeight: 600,
                    color: ACCENT_TEXT,
                  }}
                >
                  {t('langAdd')}
                </span>
                <span
                  style={{
                    ...bodyStyle(lang, TYPE.caption),
                    display: 'block',
                    color: COLORS.ink2,
                  }}
                >
                  ಕನ್ನಡ, தமிழ், 中文, 日本語…
                </span>
              </span>
            </span>
            <ChevronRight
              size={18}
              color={COLORS.ink3}
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            />
          </motion.button>
        </div>
      </Card>
      <LanguageManagerSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  );
}
