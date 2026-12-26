/** You > Language: first-class chip picker matching Places (English & Hindi built-in, + Add language opens the local pack sheet). */
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus, RefreshCw } from 'lucide-react';
import { useI18n, useLanguageSync } from '../../i18n/useI18n';
import { isPackOutdated } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import { useCopy } from '../copy';
import {
  DUR,
  EASE,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';
import { ACCENT_TEXT, Block } from './YouParts';
import { YOU_COPY } from './copy';
import { rovingKeys } from './hooks';
import { LanguageManagerSheet } from './LanguageSheet';

export { LanguageManagerSheet };

const CHIP: CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  maxWidth: '100%',
  boxSizing: 'border-box',
  borderRadius: 22,
  border: `1px solid ${COLORS.hairline}`,
  background: COLORS.white,
  margin: 0,
  textAlign: 'start',
};

/** First-class You tab section (matching PlacesGroup): pill chips with sliding ink selection + "+ Add language" chip + calm status line. */
export function LanguageSection({ i }: { i: number }) {
  const { s, lang, setLang, installedLangs, installedPacks, catalogVersion } =
    useI18n();
  const bgSync = useLanguageSync();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const effectiveCatalogVersion =
    catalogVersion ||
    (installedPacks.length > 0 ? getSourceCatalog().version : '');

  const ordered = useMemo(
    () =>
      [...installedLangs].sort(
        (a, b) => Number(b.code === 'en') - Number(a.code === 'en'),
      ),
    [installedLangs],
  );
  const activeIdx = Math.max(
    0,
    ordered.findIndex((l) => l.code === lang),
  );
  const activeLang = ordered[activeIdx] ?? ordered[0];
  const activePack = installedPacks.find((p) => p.code === activeLang?.code);
  const activeSync = activeLang ? bgSync[activeLang.code] : undefined;
  const syncing = !!activeSync && !activeSync.error;
  const syncError = activeSync?.error;
  const hasUpdate = installedPacks.some((p) =>
    isPackOutdated(p, effectiveCatalogVersion),
  );

  // The chosen chip already names the language; a line appears only when its pack needs something.
  const status = syncError
    ? t('langDownloadFailed')
    : syncing
      ? t('langBgDetails', { pct: activeSync.pct })
      : activePack?.stage === 'core'
        ? t('langFinishDetails')
        : activePack && isPackOutdated(activePack, effectiveCatalogVersion)
          ? t('langUpdateReady')
          : '';
  const caption = status && `${activeLang?.english} · ${status}`;

  const go = (n: number) => {
    const item = ordered[n];
    if (!item) return;
    setLang(item.code);
    refs.current[n]?.focus();
  };

  const trailing =
    installedPacks.length > 0 || hasUpdate ? (
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        className="app-focus"
        aria-haspopup="dialog"
        style={{
          ...bodyStyle(lang, TYPE.caption),
          fontWeight: 600,
          color: ACCENT_TEXT,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
          minHeight: 44,
          minWidth: 44,
          padding: '0 8px',
          margin: '-10px -8px',
          borderRadius: 12,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
        }}
      >
        {hasUpdate && <RefreshCw size={12} aria-hidden="true" />}
        <span>{hasUpdate ? t('langUpdate') : t('langManage')}</span>
      </motion.button>
    ) : undefined;

  return (
    <>
      <Block i={i} label={s('setLanguage')} trailing={trailing}>
        <div
          role="radiogroup"
          aria-label={s('setLanguage')}
          style={{ display: 'flex', flexWrap: 'wrap', gap: SP.sm }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {ordered.map((item, n) => {
              const on = item.code === lang;
              const color = on ? COLORS.white : COLORS.ink;
              return (
                <motion.div
                  key={item.code}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{
                    opacity: 0,
                    transition: { duration: DUR.swapOut, ease: EASE },
                  }}
                  transition={{
                    layout: reduce ? { duration: 0 } : SPRING,
                    opacity: { duration: DUR.swapIn, ease: EASE },
                  }}
                  style={{ minWidth: 0, maxWidth: '100%' }}
                >
                  <motion.button
                    ref={(el) => {
                      refs.current[n] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={
                      item.native !== item.english
                        ? `${item.native}, ${item.english}`
                        : item.english
                    }
                    tabIndex={n === activeIdx ? 0 : -1}
                    onClick={() => setLang(item.code)}
                    onKeyDown={(e) => rovingKeys(e, n, ordered.length, go)}
                    whileTap={{ scale: PRESS }}
                    transition={PRESS_T}
                    className="app-focus"
                    style={{
                      ...CHIP,
                      padding: `0 ${SP.lg}px`,
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                      WebkitTapHighlightColor: 'transparent',
                    }}
                  >
                    {on && (
                      <motion.span
                        layoutId="lang-active"
                        aria-hidden="true"
                        transition={reduce ? { duration: 0 } : SPRING}
                        style={{
                          position: 'absolute',
                          inset: -1,
                          borderRadius: 22,
                          background: COLORS.ink,
                        }}
                      />
                    )}
                    <span
                      lang={item.code}
                      style={{
                        ...bodyStyle(item.code, TYPE.bodyL),
                        fontWeight: 500,
                        color,
                        position: 'relative',
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
                      }}
                    >
                      {item.native}
                    </span>
                  </motion.button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <motion.button
            layout="position"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            whileTap={{ scale: PRESS }}
            transition={{ layout: SPRING, default: PRESS_T }}
            className="app-focus"
            style={{
              ...CHIP,
              gap: 5,
              padding: `0 ${SP.lg}px`,
              ...bodyStyle(lang, TYPE.bodyL),
              fontWeight: 500,
              color: ACCENT_TEXT,
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('langAdd')}</span>
          </motion.button>
        </div>
        {caption && (
          <p
            role={syncError ? 'alert' : undefined}
            style={{
              margin: `${SP.sm}px 0 0`,
              minHeight: 22,
              ...bodyStyle(lang, 15),
              color: syncError
                ? '#B3261E'
                : syncing || hasUpdate
                  ? ACCENT_TEXT
                  : COLORS.ink2,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {caption}
          </p>
        )}
        <div
          aria-hidden="true"
          style={{
            marginTop: 6,
            height: 2,
            borderRadius: 1,
            background: 'rgba(16,22,43,0.08)',
            overflow: 'hidden',
            opacity: syncing ? 1 : 0,
            transition: reduce
              ? 'none'
              : 'opacity 180ms cubic-bezier(0.23,1,0.32,1)',
          }}
        >
          <motion.div
            initial={false}
            animate={{
              scaleX: syncing
                ? Math.max(0.08, Math.min(1, activeSync.pct / 100))
                : 0,
            }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
            style={{
              height: '100%',
              width: '100%',
              transformOrigin: 'left center',
              background: COLORS.accent,
            }}
          />
        </div>
      </Block>
      <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
