/** You > the sign-off: what Vayu is, who made it, and where to find both. Set straight on the page, no card. */
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { PRESS, PRESS_T, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { YOU_COPY } from './copy';
import { ACCENT_TEXT } from './YouParts';

export function About() {
  const { lang } = useI18n();
  const t = useCopy(YOU_COPY);
  return (
    <footer style={{ padding: `${SP.lg}px ${SP.lg}px 0` }}>
      <p
        style={{
          margin: 0,
          ...bodyStyle(lang, 28),
          lineHeight: 1.2,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: COLORS.ink,
        }}
      >
        Vayu
      </p>
      <p
        style={{
          margin: `${SP.sm}px 0 0`,
          maxWidth: '34ch',
          ...bodyStyle(lang, TYPE.body),
          color: COLORS.ink2,
          textWrap: 'pretty',
        }}
      >
        {t('madeBy')}
      </p>
      <motion.a
        href="https://soumik.design"
        target="_blank"
        rel="noreferrer"
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        className="app-focus"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          minHeight: 44,
          marginTop: SP.sm,
          borderRadius: 12,
          ...bodyStyle(lang, TYPE.body),
          fontWeight: 600,
          color: ACCENT_TEXT,
          textDecoration: 'none',
        }}
      >
        {t('seeWork')}
        <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
      </motion.a>
      <p
        style={{
          margin: `${SP.sm}px 0 0`,
          ...bodyStyle(lang, TYPE.caption),
          color: COLORS.ink2,
        }}
      >
        vayu.soumik.design
      </p>
    </footer>
  );
}
