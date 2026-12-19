import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Check,
  ChevronRight,
  Info,
  LocateFixed,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLanguage, type Lang } from '../../context/LanguageContext';
import { usePlaces } from '../../context/PlacesContext';
import { PRESET_LOCATIONS, type LocationPoint } from '../../data/navigation';
import { useProfileName } from '../../hooks/useProfileName';
import { nameCurrentSpot } from '../../lib/geo/places';
import { isGeolocationInsecure } from '../../lib/geo/useGeolocation';
import {
  usePrefs,
  type AlertLevel,
  type DistanceUnit,
} from '../../hooks/usePrefs';
import {
  Button,
  Caption,
  FONT,
  Group,
  Row,
  SYS,
  Segmented,
  Switch,
  TEXT,
  Tile,
  UI,
  rgba,
  useT,
} from '../ui';
import {
  clearVayuStorage,
  describeGeolocationError,
  validateNewPlace,
} from '../lib/newPlace';

/** Brand mark: a quatrefoil in a squircle, the one Indic flourish. */
export function VayuMark({ size = 28 }: { size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: `linear-gradient(145deg, ${SYS.orange}, ${SYS.pink})`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={size * 0.62}
        height={size * 0.62}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        {[
          [12, 6.4],
          [12, 17.6],
          [6.4, 12],
          [17.6, 12],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={5.4}
            fill="#fff"
            fillOpacity={0.92}
          />
        ))}
        <circle cx="12" cy="12" r="2.6" fill={SYS.pink} />
      </svg>
    </span>
  );
}

const inputStyle = {
  width: '100%',
  minHeight: 44,
  padding: '0 12px',
  borderRadius: 12,
  border: 'none',
  background: UI.fill,
  color: UI.label,
  fontFamily: FONT.text,
  /* 16px stops iOS from zooming the page on focus */
  fontSize: 16,
} as const;

const linkButton = {
  minHeight: 44,
  padding: '0 4px',
  border: 'none',
  background: 'transparent',
  fontFamily: FONT.text,
  fontSize: 15,
  fontWeight: 500,
  flexShrink: 0,
} as const;

/* ── identity ─────────────────────────────────────────────────────────── */

function Identity() {
  const { name, setName, initials } = useProfileName();
  const [draft, setDraft] = useState(name === 'You' ? '' : name);
  const { t } = useT();
  const inputId = useId();
  const commit = () => setName(draft);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '8px 0 6px',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 88,
          height: 88,
          borderRadius: 999,
          background: `linear-gradient(145deg, ${SYS.pink}, ${SYS.blue})`,
          boxShadow: `0 10px 24px rgba(47,63,191,0.28), 0 0 0 2px ${rgba(SYS.gold, 0.7)}`,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT.rounded,
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        {initials}
      </div>
      <div style={{ width: '100%', marginTop: 14, textAlign: 'left' }}>
        <label
          htmlFor={inputId}
          style={{
            display: 'block',
            padding: '0 4px 6px',
            fontFamily: FONT.text,
            fontSize: 13,
            color: UI.label2,
            fontWeight: 400,
          }}
        >
          Your name · {t('आपका नाम', 'ನಿಮ್ಮ ಹೆಸರು')}
        </label>
        <input
          id={inputId}
          className="vy-focus"
          value={draft}
          maxLength={40}
          autoComplete="name"
          placeholder="You"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) =>
            e.key === 'Enter' && (e.currentTarget.blur(), e.preventDefault())
          }
          style={inputStyle}
        />
        <div style={{ padding: '6px 4px 0' }}>
          <Caption size={13}>
            Stays on this device. Used for your initials on Summary.
          </Caption>
        </div>
      </div>
    </div>
  );
}

/* ── places ───────────────────────────────────────────────────────────── */

function AddPlace({ onDone }: { onDone: () => void }) {
  const { addPlace } = usePlaces();
  const { t } = useT();
  const { lang } = useLanguage();
  const [name, setName] = useState('');
  const [point, setPoint] = useState<LocationPoint | null>(null);
  const [area, setArea] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const nameId = useId();
  /** The area name we typed in for the visitor, so a later preset pick can take it back out. */
  const autoName = useRef<string | null>(null);
  /** Bumped by every pick: a GPS answer that lands after a preset tap must not overwrite it. */
  const pickSeq = useRef(0);

  const choose = (preset: LocationPoint) => {
    pickSeq.current += 1;
    setLocating(false);
    setPoint(preset);
    setArea(undefined);
    setError(null);
    if (autoName.current !== null) setName((typed) => (typed === autoName.current ? '' : typed));
    autoName.current = null;
  };

  const useCurrentLocation = () => {
    if (isGeolocationInsecure() || !('geolocation' in navigator)) {
      setError(describeGeolocationError(null));
      return;
    }
    setLocating(true);
    setError(null);
    const seq = ++pickSeq.current;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (seq !== pickSeq.current) return;
        const { latitude, longitude } = pos.coords;
        // The popular area the visitor is in ("Indiranagar"), or the plain literals if it can't be named in ~2.5 s.
        const spot = await nameCurrentSpot(latitude, longitude, { name: 'Current location', area: 'Near your location' }, { lang });
        if (seq !== pickSeq.current) return;
        setLocating(false);
        const here: LocationPoint = { name: spot.name, lat: latitude, lng: longitude };
        const check = validateNewPlace({ name: '', point: here, area: spot.area });
        if (!check.ok) {
          setPoint(null);
          setError(check.message);
          return;
        }
        setPoint(here);
        setArea(spot.area);
        if (spot.named)
          setName((typed) => {
            if (typed.trim() && typed !== autoName.current) return typed;
            autoName.current = spot.name;
            return spot.name;
          });
      },
      (err) => {
        if (seq !== pickSeq.current) return;
        setLocating(false);
        setError(describeGeolocationError(err));
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateNewPlace({ name, point, area });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (!addPlace(result.place)) {
      setError('Could not save this place.');
      return;
    }
    onDone();
  };

  return (
    <form
      onSubmit={submit}
      aria-label="Add a place"
      style={{
        padding: '14px 16px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div>
        <label
          htmlFor={nameId}
          style={{
            display: 'block',
            paddingBottom: 6,
            fontFamily: FONT.text,
            fontSize: 13,
            color: UI.label2,
            fontWeight: 400,
          }}
        >
          Name · {t('नाम', 'ಹೆಸರು')}
        </label>
        <input
          id={nameId}
          className="vy-focus"
          value={name}
          maxLength={30}
          placeholder="Gym, Parents, Office"
          onChange={(e) => setName(e.target.value)}
          style={inputStyle}
        />
      </div>

      <div
        role="radiogroup"
        aria-label="Choose a spot in Bengaluru"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
      >
        {PRESET_LOCATIONS.map((p) => {
          const on = point?.name === p.name && area === undefined;
          return (
            <button
              key={p.name}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(p)}
              className="vy-focus vy-press"
              style={{
                minHeight: 44,
                padding: '0 14px',
                borderRadius: 999,
                border: 'none',
                background: on ? rgba(SYS.mint, 0.18) : UI.fill,
                color: on ? TEXT.mint : UI.label,
                boxShadow: on ? `inset 0 0 0 1.5px ${SYS.mint}` : 'none',
                fontFamily: FONT.text,
                fontSize: 15,
                fontWeight: on ? 600 : 400,
                transition:
                  'background-color 200ms ease-out, box-shadow 200ms ease-out',
              }}
            >
              {p.name}
            </button>
          );
        })}
      </div>

      <Button
        variant="gray"
        onClick={useCurrentLocation}
        icon={<LocateFixed size={18} strokeWidth={2.2} />}
      >
        {locating ? 'Finding you…' : 'Use current location'}
      </Button>

      {point && area !== undefined && (
        <Caption size={13}>
          {point.name !== 'Current location' && `Using ${point.name}. `}Your location is read once and only sent to
          look up the air data and the area name for that point.
        </Caption>
      )}

      <div aria-live="polite" style={{ minHeight: error ? undefined : 0 }}>
        {error && (
          <p
            role="alert"
            style={{
              margin: 0,
              fontFamily: FONT.text,
              fontSize: 14,
              lineHeight: 1.35,
              color: TEXT.red,
            }}
          >
            {error}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <Button variant="gray" onClick={onDone}>
            Cancel
          </Button>
        </div>
        <div style={{ flex: 1 }}>
          <SubmitButton disabled={!point}>Add place</SubmitButton>
        </div>
      </div>
    </form>
  );
}

function SubmitButton({
  children,
  disabled,
}: {
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      aria-disabled={disabled || undefined}
      className="vy-focus vy-press"
      style={{
        width: '100%',
        minHeight: 52,
        borderRadius: 999,
        border: 'none',
        background: disabled ? UI.fill : SYS.mint,
        color: disabled ? UI.label3 : '#fff',
        fontFamily: FONT.text,
        fontSize: 17,
        fontWeight: 600,
      }}
      onClick={(e) => disabled && e.preventDefault()}
    >
      {children}
    </button>
  );
}

function Places() {
  const { places, activePlace, setActivePlaceId, removePlace } = usePlaces();
  const { t } = useT();
  const [adding, setAdding] = useState(false);

  return (
    <Group
      header={`Places · ${t('स्थान', 'ಸ್ಥಳಗಳು')}`}
      label="Places"
      footer="The active place drives Summary and Trends. Places stay on this device."
    >
      {places.map((p) => {
        const active = p.id === activePlace.id;
        return (
          <Row key={p.id} style={{ padding: 0 }} minHeight={60}>
            <button
              type="button"
              onClick={() => setActivePlaceId(p.id)}
              aria-current={active ? 'true' : undefined}
              aria-label={`${p.name}, ${p.area}${active ? ', active' : ''}`}
              className="vy-focus"
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 60,
                padding: '10px 0 10px 16px',
                border: 'none',
                background: 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <Tile hue={active ? 'mint' : 'blue'}>
                <MapPin size={16} strokeWidth={2.2} aria-hidden="true" />
              </Tile>
              <span
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 17,
                    color: UI.label,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {p.name}
                </span>
                <Caption size={13}>{p.area}</Caption>
              </span>
              {active && (
                <Check
                  size={20}
                  strokeWidth={2.6}
                  color={TEXT.mint}
                  aria-hidden="true"
                />
              )}
            </button>
            {places.length > 1 && (
              <button
                type="button"
                onClick={() => removePlace(p.id)}
                aria-label={`Remove ${p.name}`}
                className="vy-focus vy-press"
                style={{
                  width: 48,
                  minHeight: 60,
                  border: 'none',
                  background: 'transparent',
                  color: TEXT.red,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </Row>
        );
      })}
      {adding ? (
        <AddPlace onDone={() => setAdding(false)} />
      ) : (
        <Row onClick={() => setAdding(true)} minHeight={56} role="button">
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              color: TEXT.mint,
              fontFamily: FONT.text,
              fontSize: 17,
              fontWeight: 500,
            }}
          >
            <Tile hue="mint">
              <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
            </Tile>
            Add a place
          </span>
        </Row>
      )}
    </Group>
  );
}

/* ── about & data ─────────────────────────────────────────────────────── */

function About() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <Group header="About & data">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="vy-focus"
        style={{
          width: '100%',
          minHeight: 56,
          padding: '10px 16px',
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tile hue="indigo">
            <Info size={17} strokeWidth={2.2} aria-hidden="true" />
          </Tile>
          <span
            style={{ fontFamily: FONT.text, fontSize: 17, color: UI.label }}
          >
            Where the numbers come from
          </span>
        </span>
        <span
          aria-hidden="true"
          style={{
            display: 'flex',
            color: UI.label3,
            transform: open ? 'rotate(90deg)' : 'none',
            transition: 'transform 250ms cubic-bezier(0.32,0.72,0,1)',
          }}
        >
          <ChevronRight size={18} strokeWidth={2.4} />
        </span>
      </button>
      {open && (
        <div
          id={panelId}
          style={{
            padding: '4px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            fontFamily: FONT.text,
            fontSize: 14,
            lineHeight: 1.45,
            color: UI.label2,
          }}
        >
          <p style={{ margin: 0 }}>
            <strong style={{ color: UI.label }}>Modelled.</strong> Air quality
            and PM2.5 for a place come from the Open-Meteo atmospheric model at
            that point. They are estimates, not a street-level sensor.
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: UI.label }}>Observed.</strong> Only readings
            labelled Observed come from CPCB monitoring stations, and only near
            the stations that reported them. Modelled values are never shown as
            a monitor.
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: UI.label }}>Sample.</strong> Breath rate,
            lung load and SpO₂ have no sensor in Vayu. They are labelled Sample
            and are not measurements. Derived scores say how they are
            calculated.
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: UI.label }}>Fallbacks.</strong> If a
            provider cannot be reached you will see Cached, Offline or Demo
            labels instead of a live look.
          </p>
          <p style={{ margin: 0 }}>
            Vayu is information, not a medical device or medical advice. Full
            source list: DATA_SOURCES.md in the project repository (linked from
            the README).
          </p>
        </div>
      )}
    </Group>
  );
}

/* ── clear data ───────────────────────────────────────────────────────── */

function ClearData() {
  const [confirming, setConfirming] = useState(false);

  const clear = () => {
    clearVayuStorage(window.localStorage);
    window.location.reload();
  };

  return (
    <Group footer="Removes saved places, language, name, preferences and cached air data from this device.">
      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby="vy-clear-title"
          aria-describedby="vy-clear-desc"
          style={{
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <div
              id="vy-clear-title"
              style={{
                fontFamily: FONT.text,
                fontSize: 17,
                fontWeight: 600,
                color: UI.label,
              }}
            >
              Clear all local data?
            </div>
            <p
              id="vy-clear-desc"
              style={{
                margin: '4px 0 0',
                fontFamily: FONT.text,
                fontSize: 14,
                lineHeight: 1.4,
                color: UI.label2,
              }}
            >
              This resets Vayu on this device and reloads the app. It cannot be
              undone.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <Button variant="gray" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
            <div style={{ flex: 1 }}>
              <Button hue="red" onClick={clear}>
                Clear data
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Row onClick={() => setConfirming(true)} minHeight={52} role="button">
          <span
            style={{ fontFamily: FONT.text, fontSize: 17, color: TEXT.red }}
          >
            Clear local data
          </span>
        </Row>
      )}
    </Group>
  );
}

/* ── sheet ────────────────────────────────────────────────────────────── */

export function ProfileSheet({ onDone }: { onDone?: () => void }) {
  const { lang, setLang } = useLanguage();
  const { prefs, update } = usePrefs();
  const { t } = useT();

  const langs: { id: Lang; script: string; name: string }[] = [
    { id: 'hi', script: 'हिंदी', name: 'Hindi' },
    { id: 'kn', script: 'ಕನ್ನಡ', name: 'Kannada' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '84px 1fr 84px',
          alignItems: 'center',
          padding: '16px 8px 6px',
          flexShrink: 0,
        }}
      >
        <span />
        <h2
          style={{
            margin: 0,
            textAlign: 'center',
            fontFamily: FONT.text,
            fontSize: 17,
            fontWeight: 600,
            color: UI.label,
          }}
        >
          Profile
        </h2>
        <button
          type="button"
          onClick={onDone}
          className="vy-focus vy-press"
          style={{
            ...linkButton,
            justifySelf: 'end',
            padding: '0 12px',
            fontSize: 17,
            fontWeight: 600,
            color: TEXT.blue,
          }}
        >
          Done
        </button>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          padding: '6px 16px calc(40px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <Identity />
        <Places />

        <Group
          header={`Second language · ${t('दूसरी भाषा', 'ಎರಡನೇ ಭಾಷೆ')}`}
          role="radiogroup"
          label="Second language"
          footer="Shown alongside English across Vayu."
        >
          {langs.map((o) => (
            <Row
              key={o.id}
              role="radio"
              ariaChecked={lang === o.id}
              onClick={() => setLang(o.id)}
            >
              <span
                style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}
              >
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 17,
                    color: UI.label,
                  }}
                >
                  {o.name}
                </span>
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 17,
                    color: UI.label2,
                  }}
                >
                  {o.script}
                </span>
              </span>
              {lang === o.id && (
                <Check
                  size={19}
                  strokeWidth={2.6}
                  color={TEXT.blue}
                  aria-hidden="true"
                />
              )}
            </Row>
          ))}
        </Group>

        <Group
          header={`Preferences · ${t('पसंद', 'ಆದ್ಯತೆಗಳು')}`}
          label="Preferences"
          footer="Alerts are raised only from fresh modelled AQI for the active place. Units apply to distances."
        >
          <Row>
            <span
              style={{ fontFamily: FONT.text, fontSize: 17, color: UI.label }}
            >
              Units
            </span>
            <Segmented<DistanceUnit>
              label="Distance units"
              value={prefs.units}
              onChange={(units) => update({ units })}
              options={[
                { id: 'metric', label: 'km' },
                { id: 'imperial', label: 'mi' },
              ]}
            />
          </Row>
          <Row>
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{ fontFamily: FONT.text, fontSize: 17, color: UI.label }}
              >
                AQI alerts
              </span>
              <Caption size={13}>{t('AQI अलर्ट', 'AQI ಎಚ್ಚರಿಕೆ')}</Caption>
            </span>
            <Switch
              on={prefs.aqiAlerts}
              onChange={(aqiAlerts) => update({ aqiAlerts })}
              label="AQI alerts"
            />
          </Row>
          <Row>
            <span
              style={{
                fontFamily: FONT.text,
                fontSize: 17,
                color: prefs.aqiAlerts ? UI.label : UI.label3,
              }}
            >
              Alert at
            </span>
            <Segmented<`${AlertLevel}`>
              label="Alert when AQI reaches"
              value={`${prefs.alertLevel}`}
              onChange={(v) => update({ alertLevel: v === '150' ? 150 : 100 })}
              options={[
                { id: '100', label: 'AQI 100' },
                { id: '150', label: 'AQI 150' },
              ]}
            />
          </Row>
        </Group>



        <About />
        <ClearData />

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            paddingTop: 32,
          }}
        >
          <VayuMark size={36} />
          <Caption size={13} color={UI.label3}>
            Vayu · वायु · ವಾಯು
          </Caption>
          <Caption size={12} color={UI.label3}>
            Air-aware routes for Bengaluru
          </Caption>
        </div>
      </div>
    </div>
  );
}
