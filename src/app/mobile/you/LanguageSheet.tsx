/** Full language pack manager sheet: search, device suggestion, grouped Indian & world catalogs, download progress, updates, and removal. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Download,
  Globe,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVAILABLE_LANGS,
  BUILTIN_LANGS,
  suggestedDownloadableLang,
  type LangInfo,
} from '../../i18n/catalog';
import { isPackOutdated } from '../../i18n/packs';
import { getSourceCatalog } from '../../i18n/sourceCatalog';
import { useI18n, useLanguageSync } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { EASE, PRESS, PRESS_T, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { Overlay, Tray } from '../chrome/Tray';
import { ACCENT_TEXT, Check } from './YouParts';
import { YOU_COPY } from './copy';
import { fold } from './hooks';

interface BusyState {
  pct: number;
  error?: string;
}

const PILL = {
  flexShrink: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 5,
  minHeight: 44,
  padding: '0 14px',
  borderRadius: 999,
  border: 'none',
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontVariantNumeric: 'tabular-nums',
  touchAction: 'manipulation' as const,
  WebkitTapHighlightColor: 'transparent',
};

const GROUP_CARD = {
  display: 'flex',
  flexDirection: 'column' as const,
  borderRadius: 18,
  background: COLORS.white,
  border: `1px solid ${COLORS.hairline}`,
  overflow: 'hidden',
};

export function LanguageSearch({
  value,
  onChange,
  placeholder,
  clearLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  clearLabel: string;
}) {
  const { lang } = useI18n();
  const field = useRef<HTMLInputElement>(null);
  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      style={{ margin: 0 }}
    >
      <div
        className="you-find-wrap"
        onClick={() => field.current?.focus()}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: SP.sm,
          minHeight: 44,
          padding: `0 ${SP.md}px`,
          borderRadius: 14,
          background: 'rgba(16,22,43,0.05)',
          boxSizing: 'border-box',
          cursor: 'text',
        }}
      >
        <Search
          aria-hidden="true"
          size={18}
          strokeWidth={1.75}
          color={COLORS.ink3}
          style={{ flexShrink: 0 }}
        />
        <input
          ref={field}
          className="you-find"
          type="search"
          inputMode="search"
          value={value}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          data-1p-ignore=""
          data-lpignore="true"
          onChange={(e) => onChange(e.target.value)}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            border: 'none',
            background: 'transparent',
            padding: 0,
            outline: 'none',
            color: COLORS.ink,
            ...bodyStyle(lang, 16),
          }}
        />
        {value && (
          <button
            type="button"
            aria-label={clearLabel}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              field.current?.focus();
            }}
            className="app-focus app-tap"
            style={{
              flexShrink: 0,
              width: 44,
              height: 44,
              margin: `0 -${SP.md}px 0 0`,
              border: 'none',
              borderRadius: 22,
              background: 'transparent',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                background: 'rgba(16,22,43,0.62)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={12} strokeWidth={2.5} color="#fff" />
            </span>
          </button>
        )}
      </div>
    </form>
  );
}

function AvailableRow({
  item,
  first,
  state,
  onDownload,
}: {
  item: LangInfo;
  first: boolean;
  state?: BusyState;
  onDownload: (code: string) => void;
}) {
  const { lang } = useI18n();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();
  const loading = !!state && !state.error;
  const sub =
    item.staticPack || item.corePack
      ? `${item.english} · ${t('langInstant')}`
      : item.english;

  return (
    <div
      style={{
        position: 'relative',
        borderTop: first ? 'none' : `1px solid ${COLORS.hairline}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SP.sm,
          minHeight: 56,
          padding: `8px ${SP.md}px`,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            lang={item.code}
            style={{
              ...bodyStyle(lang, TYPE.bodyL),
              fontWeight: 600,
              color: COLORS.ink,
              lineHeight: item.code === 'en' ? 1.25 : 1.45,
            }}
          >
            {item.native}
          </div>
          <div style={{ ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 }}>
            {sub}
          </div>
        </div>
        <motion.button
          type="button"
          className="app-focus"
          disabled={loading}
          whileTap={loading ? undefined : { scale: PRESS }}
          transition={PRESS_T}
          aria-label={`${state?.error ? t('langRetry') : t('langDownload')} ${item.english}`}
          onClick={() => onDownload(item.code)}
          style={{
            ...PILL,
            minWidth: 92,
            background: loading
              ? 'rgba(16,22,43,0.06)'
              : 'rgba(47,111,219,0.11)',
            color: loading ? COLORS.ink2 : ACCENT_TEXT,
            ...bodyStyle(lang, TYPE.caption),
            fontWeight: 600,
          }}
        >
          <Download size={13} aria-hidden="true" />
          <span>
            {loading
              ? t('langDownloading', { pct: state.pct })
              : state?.error
                ? t('langRetry')
                : t('langDownload')}
          </span>
        </motion.button>
      </div>
      {loading && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: SP.md,
            right: SP.md,
            bottom: 0,
            height: 2,
            borderRadius: 1,
            background: 'rgba(16,22,43,0.06)',
            overflow: 'hidden',
          }}
        >
          <motion.div
            initial={false}
            animate={{ scaleX: Math.max(0.08, Math.min(1, state.pct / 100)) }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
            style={{
              height: '100%',
              width: '100%',
              transformOrigin: 'left center',
              background: COLORS.accent,
            }}
          />
        </div>
      )}
      {state?.error && (
        <div
          role="alert"
          style={{
            ...bodyStyle(lang, TYPE.caption),
            color: '#B3261E',
            padding: `0 ${SP.md}px 10px`,
          }}
        >
          {state.error}
        </div>
      )}
    </div>
  );
}

export function LanguageManagerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    s,
    lang,
    setLang,
    installedPacks,
    catalogVersion,
    downloadLanguage,
    syncLanguageDetails,
    removeLanguage,
  } = useI18n();
  const bgSync = useLanguageSync();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<Record<string, BusyState>>({});
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const effectiveCatalogVersion =
    catalogVersion ||
    (installedPacks.length > 0 ? getSourceCatalog().version : '');

  const packByCode = useMemo(
    () => new Map(installedPacks.map((p) => [p.code, p])),
    [installedPacks],
  );
  const needle = fold(q.trim());
  const matches = (l: LangInfo) =>
    !needle || fold(`${l.native} ${l.english} ${l.code}`).includes(needle);

  const suggested = useMemo(() => {
    if (needle) return null;
    const hit = suggestedDownloadableLang();
    return hit && !packByCode.has(hit.code) ? hit : null;
  }, [needle, packByCode]);

  const installedList = useMemo(
    () => [
      ...BUILTIN_LANGS.filter(matches),
      ...AVAILABLE_LANGS.filter((l) => packByCode.has(l.code) && matches(l)),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle],
  );

  const indianList = useMemo(
    () =>
      AVAILABLE_LANGS.filter(
        (l) =>
          l.region === 'indian' &&
          !packByCode.has(l.code) &&
          l.code !== suggested?.code &&
          matches(l),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle, suggested],
  );

  const worldList = useMemo(
    () =>
      AVAILABLE_LANGS.filter(
        (l) =>
          l.region === 'world' &&
          !packByCode.has(l.code) &&
          l.code !== suggested?.code &&
          matches(l),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle, suggested],
  );

  const runDownload = async (code: string, update: boolean) => {
    setBusy((prev) => ({ ...prev, [code]: { pct: 5 } }));
    try {
      await downloadLanguage(code, {
        update,
        onProgress: (pct) => {
          if (mountedRef.current)
            setBusy((prev) => ({ ...prev, [code]: { pct } }));
        },
      });
      if (!mountedRef.current) return;
      setBusy((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      setLang(code);
    } catch {
      if (!mountedRef.current) return;
      setBusy((prev) => ({
        ...prev,
        [code]: { pct: 0, error: t('langDownloadFailed') },
      }));
    }
  };

  const labelStyle = {
    ...bodyStyle(lang, TYPE.caption),
    fontWeight: 600,
    color: COLORS.ink2,
    padding: `0 ${SP.xs}px`,
    margin: `${SP.md}px 0 ${SP.xs}px`,
  };

  const empty =
    !suggested &&
    installedList.length === 0 &&
    indianList.length === 0 &&
    worldList.length === 0;

  return (
    <Overlay>
      <Tray
        open={open}
        onClose={onClose}
        title={s('setLanguage')}
        height={580}
        footer={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
            }}
          >
            <Globe size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{t('langOfflineNote')}</span>
          </div>
        }
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            paddingBottom: SP.lg,
          }}
        >
          <LanguageSearch
            value={q}
            onChange={setQ}
            placeholder={t('langSearch')}
            clearLabel={t('langClear')}
          />

          {suggested && (
            <>
              <div
                style={{
                  ...labelStyle,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  color: ACCENT_TEXT,
                }}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{t('langSuggested')}</span>
              </div>
              <div
                style={{ ...GROUP_CARD, borderColor: 'rgba(47,111,219,0.22)' }}
              >
                <AvailableRow
                  item={suggested}
                  first
                  state={busy[suggested.code]}
                  onDownload={(c) => void runDownload(c, false)}
                />
              </div>
            </>
          )}

          {installedList.length > 0 && (
            <>
              <div style={labelStyle}>{t('langInstalled')}</div>
              <div style={GROUP_CARD}>
                {installedList.map((item, idx) => {
                  const pack = packByCode.get(item.code);
                  const bg = bgSync[item.code];
                  const bgRunning = !!bg && !bg.error;
                  const outdated =
                    !!pack && isPackOutdated(pack, effectiveCatalogVersion);
                  const state = busy[item.code];
                  const rowError =
                    state?.error ??
                    (bg?.error ? t('langDownloadFailed') : undefined);
                  const active = lang === item.code;
                  const sub =
                    item.code === 'en'
                      ? t('defaultTag')
                      : item.builtIn
                        ? `${item.english} · ${t('langBuiltIn')}`
                        : bgRunning
                          ? `${item.english} · ${t('langBgDetails', { pct: bg.pct })}`
                          : pack?.stage === 'core'
                            ? `${item.english} · ${t('langFinishDetails')}`
                            : outdated
                              ? `${item.english} · ${t('langUpdateReady')}`
                              : `${item.english} · ${t('langOfflineReady')}`;
                  return (
                    <div
                      key={item.code}
                      style={{
                        position: 'relative',
                        borderTop:
                          idx > 0 ? `1px solid ${COLORS.hairline}` : 'none',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: SP.sm,
                          minHeight: 56,
                          padding: `8px ${SP.md}px`,
                        }}
                      >
                        <button
                          type="button"
                          className="app-focus app-tap"
                          onClick={() => setLang(item.code)}
                          aria-pressed={active}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            cursor: 'pointer',
                            textAlign: 'start',
                            fontFamily: 'inherit',
                          }}
                        >
                          <span
                            lang={item.code}
                            style={{
                              ...bodyStyle(lang, TYPE.bodyL),
                              fontWeight: 600,
                              color: COLORS.ink,
                              lineHeight: item.code === 'en' ? 1.25 : 1.45,
                            }}
                          >
                            {item.native}
                          </span>
                          <span
                            style={{
                              ...bodyStyle(lang, TYPE.caption),
                              color:
                                bgRunning || outdated
                                  ? ACCENT_TEXT
                                  : COLORS.ink2,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {sub}
                          </span>
                        </button>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            flexShrink: 0,
                          }}
                        >
                          {outdated && !bgRunning && (
                            <motion.button
                              type="button"
                              className="app-focus"
                              whileTap={{ scale: PRESS }}
                              transition={PRESS_T}
                              disabled={!!state && !state.error}
                              onClick={() =>
                                void (pack?.stage === 'core'
                                  ? syncLanguageDetails(item.code)
                                  : runDownload(item.code, true))
                              }
                              style={{
                                ...PILL,
                                minWidth: 88,
                                background: 'rgba(47,111,219,0.11)',
                                color: ACCENT_TEXT,
                                ...bodyStyle(lang, TYPE.caption),
                                fontWeight: 600,
                              }}
                            >
                              <RefreshCw size={13} aria-hidden="true" />
                              <span>
                                {state && !state.error
                                  ? t('langDownloading', { pct: state.pct })
                                  : t('langUpdate')}
                              </span>
                            </motion.button>
                          )}
                          {!item.builtIn && (
                            <motion.button
                              type="button"
                              className="app-focus"
                              whileTap={{ scale: PRESS }}
                              transition={PRESS_T}
                              aria-label={`${t('langRemove')} ${item.english}`}
                              onClick={() => removeLanguage(item.code)}
                              style={{
                                ...PILL,
                                width: 44,
                                padding: 0,
                                background: 'rgba(16,22,43,0.05)',
                                color: COLORS.ink2,
                              }}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </motion.button>
                          )}
                          <Check on={active} />
                        </div>
                      </div>
                      {rowError && (
                        <div
                          role="alert"
                          style={{
                            ...bodyStyle(lang, TYPE.caption),
                            color: '#B3261E',
                            padding: `0 ${SP.md}px 10px`,
                          }}
                        >
                          {rowError}
                        </div>
                      )}
                      {bgRunning && (
                        <div
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: SP.md,
                            right: SP.md,
                            bottom: 0,
                            height: 2,
                            borderRadius: 1,
                            background: 'rgba(16,22,43,0.06)',
                            overflow: 'hidden',
                          }}
                        >
                          <motion.div
                            initial={false}
                            animate={{
                              scaleX: Math.max(0.08, Math.min(1, bg.pct / 100)),
                            }}
                            transition={{
                              duration: reduce ? 0 : 0.25,
                              ease: EASE,
                            }}
                            style={{
                              height: '100%',
                              width: '100%',
                              transformOrigin: 'left center',
                              background: COLORS.accent,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {indianList.length > 0 && (
            <>
              <div style={labelStyle}>{t('langIndian')}</div>
              <div style={GROUP_CARD}>
                {indianList.map((item, idx) => (
                  <AvailableRow
                    key={item.code}
                    item={item}
                    first={idx === 0}
                    state={busy[item.code]}
                    onDownload={(c) => void runDownload(c, false)}
                  />
                ))}
              </div>
            </>
          )}

          {worldList.length > 0 && (
            <>
              <div style={labelStyle}>{t('langWorld')}</div>
              <div style={GROUP_CARD}>
                {worldList.map((item, idx) => (
                  <AvailableRow
                    key={item.code}
                    item={item}
                    first={idx === 0}
                    state={busy[item.code]}
                    onDownload={(c) => void runDownload(c, false)}
                  />
                ))}
              </div>
            </>
          )}

          {empty && (
            <div
              role="status"
              aria-live="polite"
              style={{
                display: 'grid',
                justifyItems: 'center',
                gap: SP.sm,
                margin: `${SP.xl}px 0`,
              }}
            >
              <p
                style={{
                  ...bodyStyle(lang, TYPE.body),
                  color: COLORS.ink2,
                  textAlign: 'center',
                  margin: 0,
                }}
              >
                {t('langNone')}
              </p>
              {q && (
                <button
                  type="button"
                  className="app-focus app-tap"
                  onClick={() => setQ('')}
                  style={{
                    ...PILL,
                    background: 'rgba(47,111,219,0.11)',
                    color: ACCENT_TEXT,
                    ...bodyStyle(lang, TYPE.caption),
                    fontWeight: 600,
                  }}
                >
                  {t('langClear')}
                </button>
              )}
            </div>
          )}
        </div>
      </Tray>
    </Overlay>
  );
}
