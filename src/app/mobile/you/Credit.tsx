/** The foot of You: who made Vayu, then where to see more, each as a quiet label with its link beside it. */
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { PRESS, PRESS_T, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { YOU_COPY } from './copy';

export function Credit() {
  const { lang } = useI18n();
  const t = useCopy(YOU_COPY);
  const label = {
    ...bodyStyle(lang, TYPE.body),
    color: COLORS.ink2,
  };
  const chip = {
    ...bodyStyle(lang, TYPE.body),
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    minHeight: 34,
    padding: '0 10px',
    borderRadius: 10,
    background: 'rgba(16,22,43,0.055)',
    color: COLORS.ink,
    fontWeight: 500,
    whiteSpace: 'nowrap',
  } as const;
  const row = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: SP.sm,
    minHeight: 44,
  } as const;
  const link = (name: string, href: string, text: string) => (
    <div style={row}>
      <span style={label}>{name}</span>
      {/* 44px to press, around a smaller chip. */}
      <motion.a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`${name}: ${text}`}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        className="app-focus"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          minHeight: 44,
          borderRadius: 10,
          textDecoration: 'none',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <span style={chip}>
          {text}
          <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
        </span>
      </motion.a>
    </div>
  );
  return (
    <div
      style={{
        marginTop: SP.lg,
        padding: `${SP.xl}px ${SP.lg}px 0`,
        borderTop: `1px solid ${COLORS.hairline}`,
      }}
    >
      <h2
        style={{
          margin: 0,
          ...bodyStyle(lang, 24),
          lineHeight: lang === 'en' ? 1.25 : 1.5,
          fontWeight: 600,
          letterSpacing: lang === 'en' ? '-0.02em' : 0,
          color: COLORS.ink,
        }}
      >
        {t('makerName')}
      </h2>
      <p
        style={{
          margin: `${SP.sm}px 0 ${SP.lg}px`,
          ...bodyStyle(lang, 18),
          lineHeight: lang === 'en' ? 1.5 : 1.65,
          color: COLORS.ink2,
          textWrap: 'pretty',
        }}
      >
        {t('makerBio')}
      </p>
      {link(t('makerWork'), 'https://soumik.design/', 'soumik.design')}
      {link(
        t('makerStory'),
        'https://soumik.design/projects/vayu/',
        t('makerCase'),
      )}
      {link(t('makerApp'), 'https://vayu.soumik.design/', 'vayu.soumik.design')}
    </div>
  );
}
