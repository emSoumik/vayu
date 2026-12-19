/** The bar that takes the dock's place while a home theme is previewed on the real Today screen: pick between the three themes, then Choose or Cancel.
 * Focus lands on the selected theme when it opens, and Escape cancels. */
import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../../../../i18n/useI18n';
import { useCopy } from '../copy';
import { dockBottom } from '../Dock';
import { Glass } from '../Glass';
import { DUR, EASE_V3, SP, TYPE, V3, bodyStyle } from '../theme';
import { Segmented } from '../Ui';
import { ActionButton } from '../YouParts';
import { THEME_COPY, THEME_KEYS } from './copy';
import { HOME_THEMES, type HomeTheme } from './store';

export function PreviewBar({ theme, onPick, onChoose, onCancel, framed }: { theme: HomeTheme; onPick: (t: HomeTheme) => void; onChoose: () => void; onCancel: () => void; framed: boolean }) {
  const { s, lang } = useI18n();
  const t = useCopy(THEME_COPY);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <motion.div
      ref={root}
      role="group"
      aria-label={t('previewLabel')}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DUR.sheetIn, ease: EASE_V3, delay: 0.08 } }}
      exit={{ opacity: 0, y: 12, transition: { duration: DUR.sheetOut, ease: EASE_V3 } }}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: `0 12px ${dockBottom(framed)}`, zIndex: 41, pointerEvents: 'none' }}
    >
      {/* The dock (and its scrim) is faded out while the bar is up, so the bar brings the same soft fade: content dissolves under its bottom edge instead of showing crisp. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 140, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(243,245,249,0), rgba(243,245,249,0.9))' }} />
      <Glass radius={28} style={{ position: 'relative', pointerEvents: 'auto', display: 'flex', flexDirection: 'column', gap: SP.md, padding: SP.md, boxSizing: 'border-box', background: 'rgba(255,255,255,0.84)', border: 'none', boxShadow: '0 10px 30px -10px rgba(30,60,120,0.32)' }}>
        <Segmented<HomeTheme> id="home-theme" label={t('previewLabel')} value={theme} onChange={onPick} options={HOME_THEMES.map((h) => ({ value: h, label: t(THEME_KEYS[h].name) }))} />
        <p style={{ margin: 0, padding: `0 ${SP.xs}px`, minHeight: lang === 'en' ? 36 : 42, ...bodyStyle(lang, TYPE.caption), lineHeight: lang === 'en' ? 1.4 : 1.6, color: V3.ink2, textAlign: 'center', textWrap: 'balance' }}>{t(THEME_KEYS[theme].desc)}</p>
        <div style={{ display: 'flex', gap: SP.sm }}>
          <ActionButton onClick={onCancel}>{s('cancel')}</ActionButton>
          <ActionButton tone="primary" onClick={onChoose} style={{ flex: 2 }}>{t('choose')}</ActionButton>
        </div>
      </Glass>
    </motion.div>
  );
}
