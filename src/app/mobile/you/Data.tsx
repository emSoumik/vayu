/** You > Data. The sample-data switch row and the sources explainer as a sheet. */
import { useState } from 'react';
import { usePrefs } from '../../hooks/usePrefs';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { Overlay, Tray } from '../chrome/Tray';
import { SP, TYPE, COLORS, bodyStyle } from '../theme';
import { Cell, Chevron, RowText, SwitchCell } from './YouParts';
import { YOU_COPY } from './copy';
import { useOverlayHeight } from './hooks';

const ABOUT = [
  ['yoAbModH', 'yoAbModB'],
  ['yoAbSampleH', 'yoAbSampleB'],
  ['yoAbFallH', 'yoAbFallB'],
] as const;

function AboutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, lang } = useI18n();
  const H = useOverlayHeight();
  return (
    <Overlay>
      <Tray
        open={open}
        onClose={onClose}
        title={s('yoAboutTitle')}
        height={Math.min(H - 24, Math.max(440, Math.round(H * 0.72)))}
      >
        {ABOUT.map(([h, b]) => (
          <p
            key={h}
            style={{
              margin: `0 0 ${SP.lg}px`,
              ...bodyStyle(lang, TYPE.body),
              color: COLORS.ink2,
            }}
          >
            <strong style={{ color: COLORS.ink, fontWeight: 600 }}>
              {s(h)}
            </strong>{' '}
            {s(b)}
          </p>
        ))}
        <p
          style={{
            margin: `${SP.sm}px 0 0`,
            ...bodyStyle(lang, TYPE.caption),
            color: COLORS.ink2,
          }}
        >
          {s('yoAbDisclaimer')}
        </p>
      </Tray>
    </Overlay>
  );
}

/** Sample-data switch with a one-line caption. */
export function SampleRow() {
  const t = useCopy(YOU_COPY);
  const { prefs, update } = usePrefs();
  return (
    <SwitchCell
      on={prefs.sampleData}
      onChange={(sampleData) => update({ sampleData })}
      title={t('sampleUse')}
      caption={t('sampleCaption')}
    />
  );
}

/** Quiet text button that opens the sources explainer. */
export function AboutRow() {
  const t = useCopy(YOU_COPY);
  const [about, setAbout] = useState(false);
  return (
    <>
      <Cell minHeight={60} onClick={() => setAbout(true)}>
        <RowText title={t('howMeasure')} caption={t('howSub')} />
        <Chevron />
      </Cell>
      <AboutSheet open={about} onClose={() => setAbout(false)} />
    </>
  );
}
