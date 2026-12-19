/** You > Language: first-class chip picker matching Places (English & Hindi built-in, + Add language opens the local pack sheet). */
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus, RefreshCw } from 'lucide-react';
import { useI18n, type LangInfo } from '../../../../i18n/useI18n';
import { isPackOutdated } from '../../../../i18n/packs';
import { useCopy } from '../copy';
import { DUR, EASE_V3, PRESS, PRESS_T, SP, SPRING_V3, TYPE, V3, bodyStyle } from '../theme';
import { Segmented } from '../Ui';
import { ACCENT_TEXT, Block, Cell, Check, Group, RowText } from '../YouParts';
import { YOU_COPY } from './copy';
import { fold, rovingKeys } from './hooks';
import { LanguageManagerSheet, LanguageSearch } from './LanguageSheet';

export { LanguageManagerSheet };
export type LangOption = Pick<LangInfo, 'code' | 'native' | 'english'>;
/** Above this many languages the inline radio list gets a search field. */
const SEARCH_AT = 6;

const CHIP: CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  maxWidth: '100%',
  boxSizing: 'border-box',
  borderRadius: 22,
  border: `1px solid ${V3.hairline}`,
  background: V3.white,
  margin: 0,
  textAlign: 'start',
};

/** First-class You tab section (matching PlacesGroup): pill chips with sliding ink selection + "+ Add language" chip + calm status line. */
export function LanguageSection({ i }: { i: number }) {
  const { s, lang, setLang, installedLangs, installedPacks, catalogVersion, bgSync } = useI18n();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);

  const ordered = useMemo(
    () => [...installedLangs].sort((a, b) => Number(b.code === 'en') - Number(a.code === 'en')),
    [installedLangs],
  );
  const activeIdx = Math.max(0, ordered.findIndex((l) => l.code === lang));
  const activeLang = ordered[activeIdx] ?? ordered[0];
  const activePack = installedPacks.find((p) => p.code === activeLang?.code);
  const activeSync = activeLang ? bgSync[activeLang.code] : undefined;
  const syncing = !!activeSync && !activeSync.error;
  const hasUpdate = installedPacks.some((p) => isPackOutdated(p, catalogVersion));

  const caption = !activeLang
    ? ''
    : syncing
      ? `${activeLang.english} · ${t('langBgDetails', { pct: activeSync.pct })}`
      : activeLang.code === 'en'
        ? `${activeLang.english} · ${t('defaultTag')}`
        : activeLang.builtIn
          ? `${activeLang.english} · ${t('langBuiltIn')}`
          : activePack && activePack.stage === 'core'
            ? `${activeLang.english} · ${t('langFinishDetails')}`
            : activePack && isPackOutdated(activePack, catalogVersion)
              ? `${activeLang.english} · ${t('langUpdateReady')}`
              : `${activeLang.english} · ${t('langOfflineReady')}`;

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
        className="v3-focus"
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
        <div role="radiogroup" aria-label={s('setLanguage')} style={{ display: 'flex', flexWrap: 'wrap', gap: SP.sm }}>
          <AnimatePresence initial={false} mode="popLayout">
            {ordered.map((item, n) => {
              const on = item.code === lang;
              const color = on ? V3.white : V3.ink;
              return (
                <motion.div
                  key={item.code}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: DUR.swapOut, ease: EASE_V3 } }}
                  transition={{ layout: reduce ? { duration: 0 } : SPRING_V3, opacity: { duration: DUR.swapIn, ease: EASE_V3 } }}
                  style={{ minWidth: 0, maxWidth: '100%' }}
                >
                  <motion.button
                    ref={(el) => {
                      refs.current[n] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={item.native !== item.english ? `${item.native}, ${item.english}` : item.english}
                    tabIndex={n === activeIdx ? 0 : -1}
                    onClick={() => setLang(item.code)}
                    onKeyDown={(e) => rovingKeys(e, n, ordered.length, go)}
                    whileTap={{ scale: PRESS }}
                    transition={PRESS_T}
                    className="v3-focus"
                    style={{ ...CHIP, padding: `0 ${SP.lg}px`, cursor: 'pointer', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
                  >
                    {on && (
                      <motion.span
                        layoutId="lang-active"
                        aria-hidden="true"
                        transition={reduce ? { duration: 0 } : SPRING_V3}
                        style={{ position: 'absolute', inset: -1, borderRadius: 22, background: V3.ink }}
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
            transition={{ layout: SPRING_V3, default: PRESS_T }}
            className="v3-focus"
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
        <p style={{ margin: `${SP.sm}px 0 0`, minHeight: 22, ...bodyStyle(lang, 15), color: syncing || hasUpdate ? ACCENT_TEXT : V3.ink2, fontVariantNumeric: 'tabular-nums' }}>
          {caption}
        </p>
        {syncing && (
          <div aria-hidden="true" style={{ marginTop: 6, height: 2, borderRadius: 1, background: 'rgba(16,22,43,0.08)', overflow: 'hidden' }}>
            <motion.div
              initial={{ width: '5%' }}
              animate={{ width: `${Math.max(8, activeSync.pct)}%` }}
              transition={{ duration: reduce ? 0 : 0.25, ease: EASE_V3 }}
              style={{ height: '100%', background: V3.accent }}
            />
          </div>
        )}
      </Block>
      <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Compact card row kept for embedded contexts. */
export function LanguageRow({ langs }: { langs?: readonly LangOption[] }) {
  const { s, lang, setLang, installedLangs } = useI18n();
  const t = useCopy(YOU_COPY);
  const [open, setOpen] = useState(false);
  const list = langs ?? installedLangs;
  const ordered = useMemo(() => [...list].sort((a, b) => Number(b.code === 'en') - Number(a.code === 'en')), [list]);

  return (
    <>
      <Cell direction="column" gap={SP.sm} padding={`${SP.md}px ${SP.lg}px ${SP.md + 2}px`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SP.sm, width: '100%' }}>
          <RowText title={s('setLanguage')} />
          <button
            type="button"
            className="v3-focus"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              minHeight: 44,
              margin: '0 -8px 0 0',
              padding: '0 10px',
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
        </div>
        <Segmented<string>
          id="you-lang"
          label={s('setLanguage')}
          value={lang}
          onChange={(code) => setLang(code)}
          options={ordered.map((l) => ({
            value: l.code,
            label: <span lang={l.code}>{l.native}</span>,
            aria: l.native !== l.english ? `${l.native}, ${l.english}` : l.english,
          }))}
        />
      </Cell>
      <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Full radio list when a custom `langs` list is supplied or rendered in an inset group. */
export function LanguageGroup({ i, langs }: { i: number; langs?: readonly LangOption[] }) {
  const { s, lang, setLang, installedLangs } = useI18n();
  const t = useCopy(YOU_COPY);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const list = langs ?? installedLangs;
  const ordered = useMemo(() => [...list].sort((a, b) => Number(b.code === 'en') - Number(a.code === 'en')), [list]);
  const searchable = ordered.length > SEARCH_AT;
  const needle = fold(q.trim());
  const shown = searchable && needle ? ordered.filter((l) => fold(`${l.native} ${l.english} ${l.code}`).includes(needle)) : ordered;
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
              className="v3-focus"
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
        above={searchable ? <LanguageSearch value={q} onChange={setQ} placeholder={t('langSearch')} clearLabel={t('langClear')} /> : undefined}
      >
        <div className="you-list" role="radiogroup" aria-label={s('setLanguage')} data-lang-picker="">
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
                  caption={l.code === 'en' ? t('defaultTag') : l.native !== l.english ? <span lang="en">{l.english}</span> : undefined}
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
      {!langs && <LanguageManagerSheet open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
