/** You > Language: first-class chip picker matching Places (English & Hindi built-in, + Add language opens the local pack sheet). */
import { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, RefreshCw } from 'lucide-react';
import { useI18n, useLanguageSync, type LangInfo } from '../../i18n/useI18n';
import { isPackOutdated } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import { useCopy } from '../copy';
import { EASE, PRESS, PRESS_T, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { srOnly } from '../chrome/srOnly';
import {
  ACCENT_TEXT,
  AddRow,
  Cell,
  Check,
  DANGER,
  Group,
  ROW,
  RowText,
} from './YouParts';
import { YOU_COPY } from './copy';
import { fold, rovingKeys } from './hooks';
import { LanguageManagerSheet, LanguageSearch } from './LanguageSheet';

export { LanguageManagerSheet };
export type LangOption = Pick<LangInfo, 'code' | 'native' | 'english'>;
/** Above this many languages the inline radio list gets a search field. */
const SEARCH_AT = 6;

/** You > Language: one row per language on this device, with any pack state on its own row. Add language opens the pack sheet. */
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
  const hasUpdate = installedPacks.some((p) =>
    isPackOutdated(p, effectiveCatalogVersion),
  );
  const failed = ordered.some((l) => bgSync[l.code]?.error);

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
      <Group i={i} label={s('setLanguage')} trailing={trailing}>
        <div
          className="you-list"
          role="radiogroup"
          aria-label={s('setLanguage')}
        >
          {ordered.map((item, n) => {
            const on = item.code === lang;
            const sync = bgSync[item.code];
            const syncing = !!sync && !sync.error;
            const pack = installedPacks.find((p) => p.code === item.code);
            const status = sync?.error
              ? t('langDownloadFailed')
              : sync
                ? t('langBgDetails', { pct: sync.pct })
                : !item.builtIn && pack?.stage === 'core'
                  ? t('langFinishDetails')
                  : !item.builtIn &&
                      pack &&
                      isPackOutdated(pack, effectiveCatalogVersion)
                    ? t('langUpdateReady')
                    : '';
            const english =
              item.native !== item.english ? item.english : undefined;
            const caption = [english, status].filter(Boolean).join(' · ');
            return (
              <Cell
                key={item.code}
                role="radio"
                checked={on}
                label={[item.native, english, status]
                  .filter(Boolean)
                  .join(', ')}
                tabIndex={n === activeIdx ? 0 : -1}
                onClick={() => setLang(item.code)}
                onKeyDown={(e) => rovingKeys(e, n, ordered.length, go)}
                innerRef={(el) => {
                  refs.current[n] = el;
                }}
                minHeight={60}
              >
                <RowText
                  title={
                    <span lang={item.code} style={bodyStyle(item.code, ROW)}>
                      {item.native}
                    </span>
                  }
                  caption={
                    sync?.error ? (
                      <span style={{ color: DANGER }}>{caption}</span>
                    ) : (
                      caption || undefined
                    )
                  }
                />
                <Check on={on} />
                {syncing && (
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={{
                      scaleX: Math.max(0.08, Math.min(1, sync.pct / 100)),
                    }}
                    transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
                    style={{
                      position: 'absolute',
                      left: SP.lg,
                      right: SP.lg,
                      bottom: 0,
                      height: 2,
                      transformOrigin: 'left center',
                      background: COLORS.accent,
                    }}
                  />
                )}
              </Cell>
            );
          })}
          <AddRow onClick={() => setOpen(true)}>{t('langAdd')}</AddRow>
        </div>
        {failed && (
          <span role="alert" style={srOnly}>
            {t('langDownloadFailed')}
          </span>
        )}
      </Group>
      <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Full radio list when a custom `langs` list is supplied or rendered in an inset group. */
export function LanguageGroup({
  i,
  langs,
}: {
  i: number;
  langs?: readonly LangOption[];
}) {
  const { s, lang, setLang, installedLangs } = useI18n();
  const t = useCopy(YOU_COPY);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const list = langs ?? installedLangs;
  const ordered = useMemo(
    () =>
      [...list].sort(
        (a, b) => Number(b.code === 'en') - Number(a.code === 'en'),
      ),
    [list],
  );
  const searchable = ordered.length > SEARCH_AT;
  const needle = fold(q.trim());
  const shown =
    searchable && needle
      ? ordered.filter((l) =>
          fold(`${l.native} ${l.english} ${l.code}`).includes(needle),
        )
      : ordered;
  const selected = shown.findIndex((l) => l.code === lang);
  const tabbable = Math.max(0, selected);
  const go = (n: number) => {
    const l = shown[n];
    if (!l) return;
    setLang(l.code);
    refs.current[n]?.focus();
  };

  return (
    <>
      <Group
        i={i}
        label={s('setLanguage')}
        trailing={
          !langs ? (
            <button
              type="button"
              className="app-focus"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              style={{
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                minHeight: 44,
                padding: '0 8px',
                borderRadius: 999,
                border: 'none',
                background: 'transparent',
                color: ACCENT_TEXT,
                cursor: 'pointer',
                ...bodyStyle(lang, TYPE.body),
                fontWeight: 600,
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>{t('langAdd')}</span>
            </button>
          ) : undefined
        }
        above={
          searchable ? (
            <LanguageSearch
              value={q}
              onChange={setQ}
              placeholder={t('langSearch')}
              clearLabel={t('langClear')}
            />
          ) : undefined
        }
      >
        <div
          className="you-list"
          role="radiogroup"
          aria-label={s('setLanguage')}
          data-lang-picker=""
        >
          {shown.map((l, n) => {
            const on = l.code === lang;
            return (
              <Cell
                key={l.code}
                role="radio"
                checked={on}
                onClick={() => setLang(l.code)}
                tabIndex={n === tabbable ? 0 : -1}
                onKeyDown={(e) => rovingKeys(e, n, shown.length, go)}
                innerRef={(el) => {
                  refs.current[n] = el;
                }}
              >
                <RowText
                  title={<span lang={l.code}>{l.native}</span>}
                  caption={
                    l.code === 'en' ? (
                      t('defaultTag')
                    ) : l.native !== l.english ? (
                      <span lang="en">{l.english}</span>
                    ) : undefined
                  }
                />
                <Check on={on} />
              </Cell>
            );
          })}
          {shown.length === 0 && (
            <Cell>
              <RowText title={t('langNone')} tone="dim" />
            </Cell>
          )}
        </div>
      </Group>
      {!langs && (
        <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
