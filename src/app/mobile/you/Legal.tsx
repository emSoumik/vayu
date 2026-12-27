import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { Overlay, Tray } from '../chrome/Tray';
import { SP, TYPE, COLORS, bodyStyle } from '../theme';
import { ACCENT_TEXT, Cell, Chevron, Group, RowText } from './YouParts';
import { YOU_COPY } from './copy';
import { useOverlayHeight } from './hooks';

type LegalSheetKey = 'privacy' | 'terms' | 'sources' | null;

const PRIVACY_SECTIONS = [
  {
    heading: 'On your device',
    body: 'Preferences, saved places, theme, language, and cached air results stay in browser localStorage. Two search-ranking keys also stay local: vayu.lastFix (rounded to about 1 km, ignored after 24 hours) and vayu.placePicks (up to 60 picked spots, never leaves your device).',
  },
  {
    heading: 'Location access',
    body: 'Vayu prompts for geolocation only after you tap a location action. If permission is already granted, Routes search reads your position quietly to rank nearby results.',
  },
  {
    heading: 'Network recipients',
    body: 'Live features talk to Cloudflare Pages, OpenRouteService, Valhalla, Open-Meteo, Photon (OpenStreetMap), and CARTO or OpenFreeMap for the map. Google serves the fonts. If you add a language, MyMemory translates Vayu’s own interface text. CPCB station readings come through Vayu, so data.gov.in never sees you.',
  },
  {
    heading: 'On our server',
    body: 'Vayu counts how many route requests it handles each day. To stop abuse, it also counts requests per person under a scrambled form of your IP address that changes every day and is deleted after about two days. Finished routes and place searches are cached for up to a day, with nothing about who asked.',
  },
  {
    heading: 'Deleting data',
    body: 'There is no Vayu account or profile. Tap Clear data below or clear site storage in your browser settings to remove everything stored on this device.',
  },
] as const;

const TERMS_SECTIONS = [
  {
    heading: 'Not medical advice',
    body: 'Vayu does not diagnose, treat, prevent, or assess medical risk. Follow a qualified clinician and official public-health advisories for any health concern.',
  },
  {
    heading: 'Route and air limits',
    body: 'Values may be modeled, cached, delayed, unavailable, or labeled Demo. "Cleanest" refers only to the lowest rated returned alternative, never a guarantee of safety, legality, traffic, or lower personal exposure.',
  },
  {
    heading: 'No turn-by-turn navigation',
    body: 'Do not rely on Vayu for emergency decisions or live traffic navigation.',
  },
  {
    heading: 'Provided as-is',
    body: 'Service availability and data depend on upstream providers and are offered without warranty.',
  },
] as const;

const SOURCES = [
  {
    name: 'Open-Meteo',
    detail: 'Modeled PM2.5 and air-quality forecast context',
    href: 'https://open-meteo.com/en/docs/air-quality-api',
  },
  {
    name: 'CPCB, through data.gov.in',
    detail: 'Official station readings in India (GODL-India)',
    href: 'https://www.data.gov.in/resource/real-time-air-quality-index-various-locations',
  },
  {
    name: 'OpenRouteService',
    detail: 'Road geometry, distance, and duration for routes',
    href: 'https://openrouteservice.org/',
  },
  {
    name: 'Valhalla (FOSSGIS)',
    detail: 'Backup and extra routes',
    href: 'https://valhalla.github.io/valhalla/',
  },
  {
    name: 'Photon (komoot)',
    detail: 'Place search and nearest-locality names',
    href: 'https://photon.komoot.io/',
  },
  {
    name: 'MapLibre GL JS & MapCN',
    detail: 'Interactive map rendering (BSD 3-Clause, MIT)',
    href: 'https://maplibre.org/maplibre-gl-js/docs/',
  },
  {
    name: 'CARTO & OpenStreetMap',
    detail: 'Basemap styles and map data (ODbL)',
    href: 'https://www.openstreetmap.org/copyright',
  },
  {
    name: 'OpenFreeMap & OpenMapTiles',
    detail: 'Backup map',
    href: 'https://openfreemap.org/',
  },
] as const;

function SectionCopy({ heading, body }: { heading: string; body: string }) {
  const { lang } = useI18n();
  return (
    <p
      style={{
        margin: `0 0 ${SP.lg}px`,
        ...bodyStyle(lang, TYPE.body),
        color: COLORS.ink2,
      }}
    >
      <strong style={{ color: COLORS.ink, fontWeight: 600 }}>{heading}.</strong>{' '}
      {body}
    </p>
  );
}

function ExternalRowLink({ href, label }: { href: string; label: string }) {
  const { lang } = useI18n();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="app-focus"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        minHeight: 44,
        padding: '0 6px',
        margin: '4px -6px 0',
        ...bodyStyle(lang, TYPE.body),
        fontWeight: 500,
        color: ACCENT_TEXT,
        textDecoration: 'none',
      }}
    >
      <span>{label}</span>
      <ExternalLink aria-hidden="true" size={14} strokeWidth={2} />
    </a>
  );
}

function LegalSheet({
  active,
  onClose,
}: {
  active: LegalSheetKey;
  onClose: () => void;
}) {
  const t = useCopy(YOU_COPY);
  const { lang } = useI18n();
  const H = useOverlayHeight();
  const height = Math.min(H - 24, Math.max(440, Math.round(H * 0.72)));

  const title =
    active === 'privacy'
      ? t('privacyTitle')
      : active === 'terms'
        ? t('termsTitle')
        : active === 'sources'
          ? t('sourcesTitle')
          : '';

  return (
    <Overlay>
      <Tray
        open={active !== null}
        onClose={onClose}
        title={title}
        height={height}
      >
        {active === 'privacy' && (
          <>
            {PRIVACY_SECTIONS.map((s) => (
              <SectionCopy key={s.heading} heading={s.heading} body={s.body} />
            ))}
            <ExternalRowLink href="/privacy" label={t('openFullPage')} />
          </>
        )}
        {active === 'terms' && (
          <>
            {TERMS_SECTIONS.map((s) => (
              <SectionCopy key={s.heading} heading={s.heading} body={s.body} />
            ))}
            <ExternalRowLink href="/terms" label={t('openFullPage')} />
          </>
        )}
        {active === 'sources' && (
          <>
            {SOURCES.map((item) => (
              <p
                key={item.name}
                style={{
                  margin: `0 0 ${SP.md}px`,
                  ...bodyStyle(lang, TYPE.body),
                  color: COLORS.ink2,
                }}
              >
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: ACCENT_TEXT,
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  {item.name}
                </a>{' '}
                {item.detail}.
              </p>
            ))}
            <p
              style={{
                margin: `${SP.sm}px 0 0`,
                ...bodyStyle(lang, TYPE.caption),
                color: COLORS.ink2,
              }}
            >
              These providers do not endorse Vayu.
            </p>
          </>
        )}
      </Tray>
    </Overlay>
  );
}

/** More section in You: Privacy policy, Terms of use, and Sources & credits. */
export function LegalGroup({ i = 5 }: { i?: number }) {
  const t = useCopy(YOU_COPY);
  const [active, setActive] = useState<LegalSheetKey>(null);

  return (
    <>
      <Group i={i} label={t('moreTitle')}>
        <Cell onClick={() => setActive('privacy')}>
          <RowText title={t('privacyTitle')} caption={t('privacyCaption')} />
          <Chevron />
        </Cell>
        <Cell onClick={() => setActive('terms')}>
          <RowText title={t('termsTitle')} caption={t('termsCaption')} />
          <Chevron />
        </Cell>
        <Cell onClick={() => setActive('sources')}>
          <RowText title={t('sourcesTitle')} caption={t('sourcesCaption')} />
          <Chevron />
        </Cell>
      </Group>
      <LegalSheet active={active} onClose={() => setActive(null)} />
    </>
  );
}
