/** You tab: personal hero, Language & Places chip pickers, Home sky portraits, settings card, and footer. */
import { LayoutGroup } from 'motion/react';
import { version } from '../../../../package.json';
import { useI18n } from '../../i18n/useI18n';
import { AlertsRows, UnitsRow } from './Preferences';
import { ClearButton } from './Danger';
import { AboutButton, SampleRow } from './Data';
import { HomeThemeGroup } from './HomeTheme';
import { LanguageSection } from './Language';
import { LegalGroup } from './Legal';
import { PlacesGroup } from './Places';
import { ProfileGroup } from './Profile';
import { PAGE_X, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { Card, ScreenScroll } from '../chrome/Ui';
import { EDGE_INNER, EDGE_SCROLL, FLAT } from './surface';
import { Block, YouStyles } from './YouParts';

const APP_VERSION = `v${version.replace(/^v/, '').replace(/\.0$/, '')}`;

export function YouTab() {
  const { lang } = useI18n();
  return (
    <ScreenScroll style={EDGE_SCROLL}>
      <div
        style={{
          ...EDGE_INNER,
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
        }}
      >
        <YouStyles />
        <LayoutGroup>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: SP.xl,
              padding: `0 var(--vw-page-x, ${PAGE_X}px)`,
              paddingTop: SP.lg,
            }}
          >
            <ProfileGroup i={0} />
            <LanguageSection i={1} />
            <PlacesGroup i={2} />
            <HomeThemeGroup i={3} />
            <Block i={4}>
              <Card
                className="you-card"
                radius={20}
                style={{ padding: 0, ...FLAT }}
              >
                <UnitsRow />
                <AlertsRows />
                <SampleRow />
              </Card>
            </Block>
            <LegalGroup i={5} />
            <Block i={6}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: SP.xs,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: SP.sm,
                  }}
                >
                  <AboutButton />
                  <ClearButton />
                </div>
                <p
                  style={{
                    margin: 0,
                    textAlign: 'center',
                    ...bodyStyle(lang, TYPE.caption),
                    color: COLORS.ink2,
                  }}
                >
                  Vayu {APP_VERSION}
                </p>
              </div>
            </Block>
          </div>
        </LayoutGroup>
      </div>
    </ScreenScroll>
  );
}
