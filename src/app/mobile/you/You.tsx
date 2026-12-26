/** You tab: personal hero, Language & Places lists, Home sky portraits, settings, More, and the sign-off. */
import { LayoutGroup } from 'motion/react';
import { AlertsRows, UnitsRow } from './Preferences';
import { ClearButton } from './Danger';
import { About } from './About';
import { AboutRow, SampleRow } from './Data';
import { HomeThemeGroup } from './HomeTheme';
import { LanguageSection } from './Language';
import { LegalGroup } from './Legal';
import { PlacesGroup } from './Places';
import { ProfileGroup } from './Profile';
import { PAGE_X, SP } from '../theme';
import { Card, ScreenScroll } from '../chrome/Ui';
import { EDGE_INNER, EDGE_SCROLL, FLAT } from './surface';
import { Block, YouStyles } from './YouParts';

export function YouTab() {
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
            <LegalGroup i={5}>
              <AboutRow />
            </LegalGroup>
            <Block i={6}>
              <Card
                className="you-card"
                radius={20}
                style={{ padding: 0, ...FLAT }}
              >
                <ClearButton />
              </Card>
            </Block>
            <Block i={7}>
              <About />
            </Block>
          </div>
        </LayoutGroup>
      </div>
    </ScreenScroll>
  );
}
