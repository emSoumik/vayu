import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { useWatch } from '../context';
import { Kamal } from '../motifs';
import {
  Bezel,
  PrimaryButton,
  Reading,
  SampleTag,
  ScreenTitle,
  SecondaryButton,
  WatchScroll,
} from '../primitives';
import { BREATH_SECONDS, MONO, SANS, SERIF, pig } from '../tokens';
import type { WatchData } from '../useWatchData';

const ROUNDS = 5;
const PHASE_MS = 4000;

type Mode = 'idle' | 'run' | 'done';

export function BreatheScreen({ data }: { data: WatchData }) {
  const { t, theme, inner, reduced } = useWatch();
  const neel = pig('neel', theme);
  const rani = pig('rani', theme);
  const neem = pig('neem', theme);
  const [mode, setMode] = useState<Mode>('idle');
  const [phase, setPhase] = useState(0); // 0..ROUNDS*2-1; even = in, odd = out
  const before = useRef(data.sample.breath);

  useEffect(() => {
    if (mode !== 'run') return;
    const id = window.setTimeout(() => {
      if (phase + 1 >= ROUNDS * 2) setMode('done');
      else setPhase((p) => p + 1);
    }, PHASE_MS);
    return () => window.clearTimeout(id);
  }, [mode, phase]);

  const start = () => {
    before.current = Math.max(data.sample.breath, 15);
    setPhase(0);
    setMode('run');
  };

  const inhale = phase % 2 === 0;
  const round = Math.floor(phase / 2) + 1;
  const after = Math.max(9, before.current - 5);
  const calmer = before.current - after;
  const lotus = mode === 'run' ? 72 : Math.min(inner, 84);

  return (
    <WatchScroll gap={mode === 'run' ? 6 : 12}>
      {mode !== 'run' && (
        <ScreenTitle hindi="प्राणायाम" title="Prāṇāyāma" center />
      )}

      {mode === 'idle' && (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '2px 0',
            }}
          >
            <Kamal
              size={lotus}
              open={0.55}
              color={neel.solid}
              accent={rani.solid}
              reduced={reduced}
            />
          </div>
          <PrimaryButton
            onClick={start}
            icon={<Play size={14} strokeWidth={1.5} />}
          >
            Begin
          </PrimaryButton>
          <p
            style={{
              margin: 0,
              textAlign: 'center',
              fontFamily: SANS,
              fontSize: 11.5,
              lineHeight: 1.45,
              color: t.fg2,
            }}
          >
            {ROUNDS} rounds · 4s in, 4s out
            <br />
            <span style={{ color: t.fg3 }}>५ चक्र · ४ सेकंड अंदर, ४ बाहर</span>
          </p>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 6,
              fontFamily: SANS,
              fontSize: 10.5,
              color: t.fg3,
            }}
          >
            <SampleTag /> breath rates shown after a session
          </div>
        </>
      )}

      {mode === 'run' && (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '2px 0',
            }}
          >
            <Kamal
              size={lotus}
              open={reduced ? 0.8 : inhale ? 1 : 0}
              color={neel.solid}
              accent={rani.solid}
              seconds={BREATH_SECONDS}
              breathing
              reduced={reduced}
            />
          </div>
          <div aria-live="polite" style={{ textAlign: 'center' }}>
            <div
              style={{
                fontFamily: SERIF,
                fontStyle: 'italic',
                fontSize: 26,
                lineHeight: 1,
                color: t.fg,
              }}
            >
              {inhale ? 'Breathe in' : 'Breathe out'}
            </div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 11,
                color: t.fg2,
                marginTop: 1,
              }}
            >
              {inhale ? 'साँस लें' : 'साँस छोड़ें'}
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Breathing rounds"
            aria-valuemin={1}
            aria-valuemax={ROUNDS}
            aria-valuenow={round}
            aria-valuetext={`Round ${round} of ${ROUNDS}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              minHeight: 16,
            }}
          >
            <div style={{ display: 'flex', gap: 5 }}>
              {Array.from({ length: ROUNDS }, (_, i) => (
                <span
                  key={i}
                  style={{
                    width: i + 1 === round ? 18 : 6,
                    height: 6,
                    borderRadius: 999,
                    background: i + 1 <= round ? rani.solid : t.line,
                    transition:
                      'width 500ms cubic-bezier(0.32,0.72,0,1), background 500ms cubic-bezier(0.32,0.72,0,1)',
                  }}
                />
              ))}
            </div>
            <span
              aria-live="polite"
              style={{ fontFamily: MONO, fontSize: 10, color: t.fg3 }}
            >
              Round {round} / {ROUNDS}
            </span>
          </div>
          <SecondaryButton
            onClick={() => setMode('idle')}
            icon={<Square size={12} strokeWidth={1.6} />}
          >
            Stop · रुकें
          </SecondaryButton>
        </>
      )}

      {mode === 'done' && (
        <>
          <Bezel pigment="neem" align="center">
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: SANS,
                fontSize: 11,
                color: neem.ink,
                fontWeight: 500,
              }}
            >
              Session complete · पूर्ण <SampleTag />
            </span>
            <div
              style={{
                margin: '8px 0 2px',
                display: 'flex',
                alignItems: 'baseline',
                gap: 6,
              }}
            >
              <Reading value={calmer} size={54} color={neem.ink} />
              <span
                style={{ fontFamily: MONO, fontSize: 10.5, color: neem.ink }}
              >
                rpm
              </span>
            </div>
            <span
              style={{
                fontFamily: SERIF,
                fontStyle: 'italic',
                fontSize: 20,
                color: neem.ink,
                lineHeight: 1.1,
              }}
            >
              calmer
            </span>
            <span
              style={{
                fontFamily: SANS,
                fontSize: 11,
                color: neem.ink,
                opacity: 0.85,
                marginTop: 1,
              }}
            >
              अधिक शांत · illustrative
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                marginTop: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Reading
                  value={before.current}
                  unit="rpm"
                  size={20}
                  color={t.fg}
                />
                <span
                  style={{
                    fontFamily: SANS,
                    fontSize: 10.5,
                    color: neem.ink,
                    opacity: 0.8,
                  }}
                >
                  Before
                </span>
              </div>
              <span
                aria-hidden="true"
                style={{ width: 18, height: 1, background: neem.solid }}
              />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Reading value={after} unit="rpm" size={20} color={t.fg} />
                <span
                  style={{
                    fontFamily: SANS,
                    fontSize: 10.5,
                    color: neem.ink,
                    opacity: 0.8,
                  }}
                >
                  After
                </span>
              </div>
            </div>
          </Bezel>
          <PrimaryButton onClick={() => setMode('idle')}>Done</PrimaryButton>
        </>
      )}
    </WatchScroll>
  );
}
