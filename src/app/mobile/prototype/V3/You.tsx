/** V3 "Sky" You tab: personal hero, first-class Language & Places chip pickers, Home sky portraits, compact settings card, and quiet footer. */
import { LayoutGroup } from 'motion/react';
import { version } from '../../../../../package.json';
import { useI18n } from '../../../i18n/useI18n';
import { AlertsRows, UnitsRow } from './you/Preferences';
import { ClearButton } from './you/Danger';
import { AboutButton, SampleRow } from './you/Data';
import { HomeThemeGroup } from './you/HomeTheme';
import { LanguageSection } from './you/Language';
import { PlacesGroup } from './you/Places';
import { ProfileGroup } from './you/Profile';
import { PAGE_X, SP, TYPE, V3, bodyStyle } from './theme';
import { Card, ScreenScroll } from './Ui';
import { EDGE_INNER, EDGE_SCROLL, FLAT } from './you/surface';
import { Block, YouStyles } from './YouParts';

export function YouTab() {
  const { lang } = useI18n();
  return (
    <ScreenScroll style={EDGE_SCROLL}>
      <div style={EDGE_INNER}>
        <YouStyles />
        <LayoutGroup>
          <div style={{ display: 'flex', flexDirection: 'column', gap: SP.xl, padding: `0 ${PAGE_X}px`, paddingTop: SP.lg }}>
            <ProfileGroup i={0} />
            <LanguageSection i={1} />
            <PlacesGroup i={2} />
            <HomeThemeGroup i={3} />
            <Block i={4}>
              <Card className="you-card" radius={20} style={{ padding: 0, ...FLAT }}>
                <UnitsRow />
                <AlertsRows />
                <SampleRow />
              </Card>
            </Block>
            <Block i={5}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SP.xs }}>
                <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: SP.sm }}>
                  <AboutButton />
                  <ClearButton />
                </div>
                <p style={{ margin: 0, textAlign: 'center', ...bodyStyle(lang, TYPE.caption), color: V3.ink2 }}>Vayu {version}</p>
              </div>
            </Block>
          </div>
        </LayoutGroup>
      </div>
    </ScreenScroll>
  );
}
