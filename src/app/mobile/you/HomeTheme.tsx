/** You > Home sky: the three skies as tall live portraits in one row, each with its name. Tapping one previews it on the real Today screen (themes/picker.ts); the ink disc with a check marks the saved one. */
import { useContext } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check as CheckIcon } from 'lucide-react';
import { usePrefs } from '../../hooks/usePrefs';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { PRESS, PRESS_T, SP, SPRING, COLORS, bodyStyle } from '../theme';
import { ThemePickerCtx } from '../themes/picker';
import { THEME_COPY, THEME_KEYS } from '../themes/copy';
import { HOME_THEMES } from '../themes/store';
import { ThemeThumb } from '../themes/ThemeThumb';
import { Block } from './YouParts';

export function HomeThemeGroup({ i }: { i: number }) {
  const { lang } = useI18n();
  const { prefs } = usePrefs();
  const { aqi, start } = useContext(ThemePickerCtx);
  const t = useCopy(THEME_COPY);
  const reduce = useReducedMotion();
  return (
    <Block i={i} label={t('groupTitle')}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: SP.md,
        }}
      >
        {HOME_THEMES.map((theme) => {
          const on = theme === prefs.homeTheme;
          const name = t(THEME_KEYS[theme].name);
          return (
            <motion.button
              key={theme}
              type="button"
              onClick={() => start(theme)}
              aria-label={`${name}${on ? `, ${t('current')}` : ''}`}
              whileTap={{ scale: PRESS }}
              transition={PRESS_T}
              className="app-focus"
              style={{
                minWidth: 0,
                margin: 0,
                padding: 0,
                border: 'none',
                borderRadius: 16,
                background: 'transparent',
                textAlign: 'center',
                cursor: 'pointer',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <span style={{ position: 'relative', display: 'block' }}>
                <ThemeThumb
                  theme={theme}
                  aqi={aqi}
                  width="100%"
                  height="auto"
                  radius={16}
                />
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
                  transition={reduce ? { duration: 0 } : SPRING}
                  style={{
                    position: 'absolute',
                    right: 6,
                    bottom: 6,
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    background: COLORS.ink,
                    color: COLORS.white,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <CheckIcon size={14} strokeWidth={2.5} />
                </motion.span>
              </span>
              <span
                style={{
                  display: 'block',
                  marginTop: SP.sm,
                  ...bodyStyle(lang, 14),
                  fontWeight: 500,
                  color: COLORS.ink,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  lineHeight: lang === 'en' ? 1.3 : 1.55,
                }}
              >
                {name}
              </span>
            </motion.button>
          );
        })}
      </div>
    </Block>
  );
}
