/** Full language pack manager sheet: search, device suggestion, grouped Indian & world catalogs, download progress, updates, and removal. */
import { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Download, Globe, RefreshCw, Search, Sparkles, Trash2, X } from 'lucide-react';
import { AVAILABLE_LANGS, BUILTIN_LANGS, suggestedDownloadableLang, type LangInfo } from '../../../../i18n/catalog';
import { isPackOutdated } from '../../../../i18n/packs';
import { useI18n } from '../../../../i18n/useI18n';
import { useCopy } from '../copy';
import { EASE_V3, PRESS, PRESS_T, SP, TYPE, V3, bodyStyle } from '../theme';
import { Overlay, Tray } from '../Tray';
import { ACCENT_TEXT, Check } from '../YouParts';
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
  minHeight: 36,
  padding: '0 12px',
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
  background: V3.white,
  border: `1px solid ${V3.hairline}`,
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
    <label style={{ display: 'flex', alignItems: 'center', gap: SP.sm, minHeight: 44, padding: `0 ${SP.md}px`, borderRadius: 14, background: 'rgba(16,22,43,0.05)', boxSizing: 'border-box', cursor: 'text' }}>
      <Search aria-hidden="true" size={18} strokeWidth={1.75} color={V3.ink3} style={{ flexShrink: 0 }} />
      <input
        ref={field}
        className="you-find"
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => onChange(e.target.value)}
        style={{ flex: 1, minWidth: 0, minHeight: 44, border: 'none', background: 'transparent', padding: 0, outline: 'none', color: V3.ink, ...bodyStyle(lang, 16) }}
      />
      {value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            field.current?.focus();
          }}
          className="v3-focus"
          style={{ flexShrink: 0, width: 44, height: 44, margin: `0 -${SP.md}px 0 0`, border: 'none', borderRadius: 22, background: 'transparent', display: 'grid', placeItems: 'center', cursor: 'pointer', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
        >
          <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 10, background: 'rgba(16,22,43,0.3)', display: 'grid', placeItems: 'center' }}>
            <X size={12} strokeWidth={2.5} color="#fff" />
          </span>
        </button>
      )}
    </label>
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
  const sub = item.staticPack || item.corePack ? `${item.english} · ${t('langInstant')}` : item.english;

  return (
    <div style={{ position: 'relative', borderTop: first ? 'none' : `1px solid ${V3.hairline}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SP.sm, minHeight: 56, padding: `8px ${SP.md}px` }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div lang={item.code} style={{ ...bodyStyle(lang, TYPE.bodyL), fontWeight: 600, color: V3.ink, lineHeight: item.code === 'en' ? 1.25 : 1.45 }}>
            {item.native}
          </div>
          <div style={{ ...bodyStyle(lang, TYPE.caption), color: V3.ink2 }}>{sub}</div>
        </div>
        <motion.button
          type="button"
          className="v3-focus"
          disabled={loading}
          whileTap={loading ? undefined : { scale: PRESS }}
          transition={PRESS_T}
          aria-label={`${state?.error ? t('langRetry') : t('langDownload')} ${item.english}`}
          onClick={() => onDownload(item.code)}
          style={{
            ...PILL,
            minWidth: 92,
            background: loading ? 'rgba(16,22,43,0.06)' : 'rgba(47,111,219,0.11)',
            color: loading ? V3.ink2 : ACCENT_TEXT,
            ...bodyStyle(lang, TYPE.caption),
            fontWeight: 600,
          }}
        >
          <Download size={13} aria-hidden="true" />
          <span>{loading ? t('langDownloading', { pct: state.pct }) : state?.error ? t('langRetry') : t('langDownload')}</span>
        </motion.button>
      </div>
      {loading && (
        <div aria-hidden="true" style={{ position: 'absolute', left: SP.md, right: SP.md, bottom: 0, height: 2, borderRadius: 1, background: 'rgba(16,22,43,0.06)', overflow: 'hidden' }}>
          <motion.div
            initial={{ width: '5%' }}
            animate={{ width: `${Math.max(8, state.pct)}%` }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE_V3 }}
            style={{ height: '100%', background: V3.accent }}
          />
        </div>
      )}
      {state?.error && (
        <div role="alert" style={{ ...bodyStyle(lang, TYPE.caption), color: '#B3261E', padding: `0 ${SP.md}px 10px` }}>
          {state.error}
        </div>
      )}
    </div>
  );
}

export function LanguageManagerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, lang, setLang, installedPacks, catalogVersion, bgSync, downloadLanguage, syncLanguageDetails, removeLanguage } = useI18n();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<Record<string, BusyState>>({});

  const packByCode = useMemo(() => new Map(installedPacks.map((p) => [p.code, p])), [installedPacks]);
  const needle = fold(q.trim());
  const matches = (l: LangInfo) => !needle || fold(`${l.native} ${l.english} ${l.code}`).includes(needle);

  const suggested = useMemo(() => {
    if (needle) return null;
    const hit = suggestedDownloadableLang();
    return hit && !packByCode.has(hit.code) ? hit : null;
  }, [needle, packByCode]);

  const installedList = useMemo(
    () => [...BUILTIN_LANGS.filter(matches), ...AVAILABLE_LANGS.filter((l) => packByCode.has(l.code) && matches(l))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle],
  );

  const indianList = useMemo(
    () => AVAILABLE_LANGS.filter((l) => l.region === 'indian' && !packByCode.has(l.code) && l.code !== suggested?.code && matches(l)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle, suggested],
  );

  const worldList = useMemo(
    () => AVAILABLE_LANGS.filter((l) => l.region === 'world' && !packByCode.has(l.code) && l.code !== suggested?.code && matches(l)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [packByCode, needle, suggested],
  );

  const runDownload = async (code: string, update: boolean) => {
    setBusy((prev) => ({ ...prev, [code]: { pct: 5 } }));
    try {
      await downloadLanguage(code, {
        update,
        onProgress: (pct) => setBusy((prev) => ({ ...prev, [code]: { pct } })),
      });
      setBusy((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      setLang(code);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Download failed';
      setBusy((prev) => ({ ...prev, [code]: { pct: 0, error: msg } }));
    }
  };

  const labelStyle = {
    ...bodyStyle(lang, TYPE.caption),
    fontWeight: 600,
    color: V3.ink2,
    padding: `0 ${SP.xs}px`,
    margin: `${SP.md}px 0 ${SP.xs}px`,
  };

  const empty = !suggested && installedList.length === 0 && indianList.length === 0 && worldList.length === 0;

  return (
    <Overlay>
      <Tray
        open={open}
        onClose={onClose}
        title={s('setLanguage')}
        height={580}
        footer={
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, ...bodyStyle(lang, TYPE.caption), color: V3.ink2 }}>
            <Globe size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{t('langOfflineNote')}</span>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: SP.lg }}>
          <LanguageSearch value={q} onChange={setQ} placeholder={t('langSearch')} clearLabel={t('langClear')} />

          {suggested && (
            <>
              <div style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: 5, color: ACCENT_TEXT }}>
                <Sparkles size={13} aria-hidden="true" />
                <span>{t('langSuggested')}</span>
              </div>
              <div style={{ ...GROUP_CARD, borderColor: 'rgba(47,111,219,0.22)' }}>
                <AvailableRow item={suggested} first state={busy[suggested.code]} onDownload={(c) => void runDownload(c, false)} />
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
                  const outdated = !!pack && isPackOutdated(pack, catalogVersion);
                  const state = busy[item.code];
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
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: SP.sm,
                        minHeight: 56,
                        padding: `8px ${SP.md}px`,
                        borderTop: idx > 0 ? `1px solid ${V3.hairline}` : 'none',
                      }}
                    >
                      <button
                        type="button"
                        className="v3-focus"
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
                        <span lang={item.code} style={{ ...bodyStyle(lang, TYPE.bodyL), fontWeight: 600, color: V3.ink, lineHeight: item.code === 'en' ? 1.25 : 1.45 }}>
                          {item.native}
                        </span>
                        <span style={{ ...bodyStyle(lang, TYPE.caption), color: bgRunning || outdated ? ACCENT_TEXT : V3.ink2, fontVariantNumeric: 'tabular-nums' }}>{sub}</span>
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {outdated && !bgRunning && (
                          <motion.button
                            type="button"
                            className="v3-focus"
                            whileTap={{ scale: PRESS }}
                            transition={PRESS_T}
                            disabled={!!state && !state.error}
                            onClick={() =>
                              void (pack?.stage === 'core' ? syncLanguageDetails(item.code) : runDownload(item.code, true))
                            }
                            style={{ ...PILL, background: 'rgba(47,111,219,0.11)', color: ACCENT_TEXT, ...bodyStyle(lang, TYPE.caption), fontWeight: 600 }}
                          >
                            <RefreshCw size={13} aria-hidden="true" />
                            <span>{state && !state.error ? t('langDownloading', { pct: state.pct }) : t('langUpdate')}</span>
                          </motion.button>
                        )}
                        {!item.builtIn && (
                          <motion.button
                            type="button"
                            className="v3-focus"
                            whileTap={{ scale: PRESS }}
                            transition={PRESS_T}
                            aria-label={`${t('langRemove')} ${item.english}`}
                            onClick={() => removeLanguage(item.code)}
                            style={{ ...PILL, width: 36, padding: 0, background: 'rgba(16,22,43,0.05)', color: V3.ink2 }}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </motion.button>
                        )}
                        <Check on={active} />
                      </div>
                      {bgRunning && (
                        <div aria-hidden="true" style={{ position: 'absolute', left: SP.md, right: SP.md, bottom: 0, height: 2, borderRadius: 1, background: 'rgba(16,22,43,0.06)', overflow: 'hidden' }}>
                          <motion.div
                            initial={{ width: '5%' }}
                            animate={{ width: `${Math.max(8, bg.pct)}%` }}
                            transition={{ duration: reduce ? 0 : 0.25, ease: EASE_V3 }}
                            style={{ height: '100%', background: V3.accent }}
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
                  <AvailableRow key={item.code} item={item} first={idx === 0} state={busy[item.code]} onDownload={(c) => void runDownload(c, false)} />
                ))}
              </div>
            </>
          )}

          {worldList.length > 0 && (
            <>
              <div style={labelStyle}>{t('langWorld')}</div>
              <div style={GROUP_CARD}>
                {worldList.map((item, idx) => (
                  <AvailableRow key={item.code} item={item} first={idx === 0} state={busy[item.code]} onDownload={(c) => void runDownload(c, false)} />
                ))}
              </div>
            </>
          )}

          {empty && (
            <p style={{ ...bodyStyle(lang, TYPE.body), color: V3.ink2, textAlign: 'center', margin: `${SP.xl}px 0` }}>
              {t('langNone')}
            </p>
          )}
        </div>
      </Tray>
    </Overlay>
  );
}
