/** Step 4, after the place. The three home skies as tall live portraits at the picked place's real air; tapping one saves it and
 * repaints the whole sky behind the flow at once, so the choice is made by seeing it, not by reading about it. Writes prefs live (like alerts). */
import { useRef, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { usePrefs } from '../../hooks/usePrefs';
import { Card, SwapText } from '../chrome/Ui';
import { FLAT } from '../you/surface';
import { useCopy } from '../copy';
import { PRESS, PRESS_T, SP, SPRING, TYPE, COLORS, bodyStyle } from '../theme';
import { THEME_COPY, THEME_KEYS } from '../themes/copy';
import { HOME_THEMES, useHomeTheme, type HomeTheme } from '../themes/store';
import { ThemeThumb } from '../themes/ThemeThumb';
import { ONB } from './copy';
import { StepHeader } from './parts';
import type { Tone } from './tone';

export function ThemeStep({
  tone,
  headingRef,
  aqi,
}: {
  tone: Tone;
  headingRef: (el: HTMLHeadingElement | null) => void;
  aqi: number | null;
}) {
  const { lang } = useI18n();
  const t = useCopy(THEME_COPY);
  const o = useCopy(ONB);
  const { update } = usePrefs();
  const current = useHomeTheme();
  const reduce = useReducedMotion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const pick = (theme: HomeTheme) => update({ homeTheme: theme });
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const d =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + HOME_THEMES.length) % HOME_THEMES.length;
    pick(HOME_THEMES[next]);
    refs.current[next]?.focus();
  };
  return (
    // The card sits low, so the live sky stays open above it: that is where Bloom's aura and Horizon's light play when a theme is tapped.
    <div
      style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <StepHeader
        title={o('themeTitle')}
        subtitle={o('themeSub')}
        tone={tone}
        headingRef={headingRef}
      />
      <div style={{ flex: 1, minHeight: SP.xl }} />
      <div>
        <Card style={{ padding: SP.lg, ...FLAT }}>
          <div
            role="radiogroup"
            aria-label={o('themeTitle')}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: SP.md,
            }}
          >
            {HOME_THEMES.map((theme, i) => {
              const on = theme === current;
              const name = t(THEME_KEYS[theme].name);
              return (
                <motion.button
                  key={theme}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={name}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(theme)}
                  onKeyDown={(e) => onKeyDown(e, i)}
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
                  <motion.span
                    initial={false}
                    animate={{ y: on ? -4 : 0 }}
                    transition={reduce ? { duration: 0 } : SPRING}
                    style={{ position: 'relative', display: 'block' }}
                  >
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
                      <Check size={14} strokeWidth={2.5} />
                    </motion.span>
                  </motion.span>
                  <span
                    style={{
                      display: 'block',
                      marginTop: SP.sm,
                      ...bodyStyle(lang, 15),
                      fontWeight: 600,
                      color: on ? COLORS.ink : COLORS.ink2,
                      transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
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
          <p
            aria-live="polite"
            style={{
              margin: SP.lg + 'px 0 0',
              minHeight: lang === 'en' ? 64 : 76,
              ...bodyStyle(lang, TYPE.body),
              lineHeight: lang === 'en' ? 1.4 : 1.6,
              color: COLORS.ink2,
              textAlign: 'center',
              textWrap: 'balance',
            }}
          >
            <SwapText id={current}>{t(THEME_KEYS[current].desc)}</SwapText>
          </p>
        </Card>
      </div>
    </div>
  );
}
