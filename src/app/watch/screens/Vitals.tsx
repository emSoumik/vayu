import React from 'react';
import { useWatch } from '../context';
import { ChakraGauge } from '../motifs';
import {
  Bi,
  Chip,
  Group,
  Reading,
  Row,
  SampleTag,
  ScreenTitle,
  WatchScroll,
} from '../primitives';
import { SANS, aqiInfo, pig } from '../tokens';
import { STATUS_PIGMENT } from '../status';
import type { WatchData } from '../useWatchData';

export function VitalsScreen({ data }: { data: WatchData }) {
  const { t, theme, inner, reduced } = useWatch();
  const { air, sample } = data;
  const comfort = sample.comfort;
  const band =
    comfort == null
      ? 'neel'
      : comfort >= 70
        ? 'neem'
        : comfort >= 45
          ? 'haldi'
          : 'kesar';
  const gauge = pig(band, theme);
  const airColor = pig(
    air.aqi == null ? 'neel' : aqiInfo(air.aqi).pigment,
    theme,
  );
  const rani = pig('rani', theme);
  const spo = pig(sample.spo2 >= 95 ? 'neem' : 'sindoor', theme);
  const dot = (c: string) => (
    <span
      style={{
        width: 7,
        height: 7,
        borderRadius: 999,
        background: c,
        flexShrink: 0,
      }}
    />
  );

  return (
    <WatchScroll>
      <ScreenTitle hindi="स्वास्थ्य" title="Vitals" center />
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <ChakraGauge
          size={Math.min(inner, 124)}
          value={comfort ?? 0}
          color={gauge.solid}
          track={t.line}
          reduced={reduced}
        >
          <Reading value={comfort ?? '—'} size={40} />
          <span
            style={{
              fontFamily: SANS,
              fontSize: 10.5,
              color: t.fg3,
              marginTop: 2,
            }}
          >
            Comfort
          </span>
          <span style={{ marginTop: 2 }}>
            <SampleTag size={8} />
          </span>
        </ChakraGauge>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Chip pigment={STATUS_PIGMENT[air.status]} dot>
          {air.statusLabel} · {data.placeName}
        </Chip>
      </div>
      <Group label="Readings">
        <Row>
          <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {dot(airColor.solid)}
            <Bi en="Air" hi={`हवा · ${air.statusLabel}`} />
          </span>
          <Reading value={air.aqi ?? '—'} unit="AQI" color={airColor.ink} />
        </Row>
        <Row>
          <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {dot(rani.solid)}
            <Bi en="Breath" hi="साँस" tag={<SampleTag />} />
          </span>
          <Reading value={sample.breath} unit="rpm" color={rani.ink} />
        </Row>
        <Row>
          <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {dot(spo.solid)}
            <Bi en="SpO₂" hi="ऑक्सीजन" tag={<SampleTag />} />
          </span>
          <Reading value={sample.spo2} unit="%" color={spo.ink} />
        </Row>
      </Group>
    </WatchScroll>
  );
}
