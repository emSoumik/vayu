/** You > Language: a row per language with a tick on the chosen one, + Add language last (it opens the local pack sheet). */
import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, RefreshCw } from 'lucide-react';
import { useI18n, useLanguageSync, type LangInfo } from '../../i18n/useI18n';
import { isPackOutdated } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import { useCopy } from '../copy';
import { PRESS, PRESS_T, TYPE, bodyStyle } from '../theme';
import { ACCENT_TEXT, Cell, Check, DANGER, Group, RowText } from './YouParts';
import { YOU_COPY } from './copy';
import { fold, rovingKeys } from './hooks';
import { LanguageManagerSheet, LanguageSearch } from './LanguageSheet';

export { LanguageManagerSheet };
export type LangOption = Pick<LangInfo, 'code' | 'native' | 'english'>;
/** Above this many languages the inline radio list gets a search field. */
const SEARCH_AT = 6;

/** The You tab section: the installed languages as rows; a row says what its pack needs. */
export function LanguageSection({ i }: { i: number }) {
  const { s, lang, setLang, installedLangs, installedPacks, catalogVersion } =
    useI18n();
  const bgSync = useLanguageSync();
  const t = useCopy(YOU_COPY);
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

  // Under each language: what it is, or what it needs. The chosen row carries its download state.
  const captionOf = (item: LangInfo) => {
    const sync = bgSync[item.code];
    const pack = installedPacks.find((p) => p.code === item.code);
    if (sync?.error) return t('langDownloadFailed');
    if (sync) return t('langBgDetails', { pct: sync.pct });
    if (item.code === 'en') return t('defaultTag');
    if (pack?.stage === 'core') return t('langFinishDetails');
    if (pack && isPackOutdated(pack, effectiveCatalogVersion))
      return t('langUpdateReady');
    return item.native !== item.english ? item.english : undefined;
  };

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
            const failed = !!bgSync[item.code]?.error;
            return (
              <Cell
                key={item.code}
                role="radio"
                checked={on}
                label={
                  item.native !== item.english
                    ? `${item.native}, ${item.english}`
                    : item.english
                }
                tabIndex={n === activeIdx ? 0 : -1}
                onClick={() => setLang(item.code)}
                onKeyDown={(e) => rovingKeys(e, n, ordered.length, go)}
                innerRef={(el) => {
                  refs.current[n] = el;
                }}
                minHeight={60}
              >
                <RowText
                  title={<span lang={item.code}>{item.native}</span>}
                  caption={
                    failed ? (
                      <span role="alert" style={{ color: DANGER }}>
                        {captionOf(item)}
                      </span>
                    ) : (
                      captionOf(item)
                    )
                  }
                />
                <Check on={on} />
              </Cell>
            );
          })}
          <Cell label={t('langAdd')} onClick={() => setOpen(true)}>
            <RowText title={`+ ${t('langAdd')}`} tone="accent" />
          </Cell>
        </div>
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
