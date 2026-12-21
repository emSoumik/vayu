/** The bar that takes the dock's place while a home theme is previewed on the real Today screen: pick between the three themes, then Choose or Cancel.
 * Focus lands on the selected theme when it opens, and Escape cancels. */
import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { dockBottom } from '../chrome/dockConfig';
import { Glass } from '../chrome/Glass';
import { DUR, EASE, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { Segmented } from '../chrome/Ui';
import { ActionButton } from '../you/YouParts';
import { THEME_COPY, THEME_KEYS } from './copy';
import { HOME_THEMES, type HomeTheme } from './store';

export function PreviewBar({
  theme,
  onPick,
  onChoose,
  onCancel,
  framed,
}: {
  theme: HomeTheme;
  onPick: (t: HomeTheme) => void;
  onChoose: () => void;
  onCancel: () => void;
  framed: boolean;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(THEME_COPY);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current
      ?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const options = useMemo(
    () => HOME_THEMES.map((h) => ({ value: h, label: t(THEME_KEYS[h].name) })),
    [t],
  );

  return (
    <motion.div
      ref={root}
      role="group"
      aria-label={t('previewLabel')}
      initial={{ opacity: 0, y: 16 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { duration: DUR.sheetIn, ease: EASE, delay: 0.04 },
      }}
      exit={{
        opacity: 0,
        y: 12,
        transition: { duration: DUR.sheetOut, ease: EASE },
      }}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingLeft: 'max(var(--vw-page-x, 12px), var(--vw-safe-left, 0px))',
        paddingRight: 'max(var(--vw-page-x, 12px), var(--vw-safe-right, 0px))',
        paddingBottom: dockBottom(framed),
        zIndex: 41,
        pointerEvents: 'none',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      {/* The dock (and its scrim) is faded out while the bar is up, so the bar brings the same soft fade: content dissolves under its bottom edge instead of showing crisp. */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: 140,
          pointerEvents: 'none',
          background:
            'linear-gradient(to bottom, rgba(243,245,249,0), rgba(243,245,249,0.52) 48%, rgba(243,245,249,0.94))',
        }}
      />
      <Glass
        radius="var(--vw-r-sheet, 28px)"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 440,
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: SP.md,
          padding: SP.md,
          boxSizing: 'border-box',
          background: 'rgba(236,239,246,0.78)',
          backdropFilter: 'blur(26px) saturate(1.9) brightness(1.03)',
          WebkitBackdropFilter: 'blur(26px) saturate(1.9) brightness(1.03)',
          border: 'none',
          boxShadow:
            '0 0 0 0.5px rgba(16,22,43,0.08), inset 0 1px 0.5px rgba(255,255,255,0.88), 0 12px 32px -12px rgba(16,22,43,0.24)',
        }}
      >
        <Segmented<HomeTheme>
          id="home-theme"
          label={t('previewLabel')}
          value={theme}
          onChange={onPick}
          options={options}
          style={{ borderRadius: 'calc(var(--vw-r-sheet, 28px) - 12px)' }}
        />
        <p
          style={{
            margin: 0,
            padding: `0 ${SP.xs}px`,
            minHeight: lang === 'en' ? 36 : 42,
            ...bodyStyle(lang, TYPE.caption),
            lineHeight: lang === 'en' ? 1.4 : 1.6,
            color: COLORS.ink2,
            textAlign: 'center',
            textWrap: 'balance',
          }}
        >
          {t(THEME_KEYS[theme].desc)}
        </p>
        <div style={{ display: 'flex', gap: SP.sm }}>
          <ActionButton onClick={onCancel}>{s('cancel')}</ActionButton>
          <ActionButton tone="primary" onClick={onChoose} style={{ flex: 2 }}>
            {t('choose')}
          </ActionButton>
        </div>
      </Glass>
    </motion.div>
  );
}
