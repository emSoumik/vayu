import React from 'react';
import { Phool } from './motifs';
import { PIGMENTS, SIZES } from './tokens';

const TITANIUM =
  'linear-gradient(145deg, #dedbd3 0%, #aaa69d 26%, #ece9e2 48%, #8e8a81 76%, #cdc9bf 100%)';
const CASE_SHADOW =
  '0 40px 50px -28px rgba(30,30,60,0.38), 0 10px 22px -12px rgba(30,30,60,0.22), inset 0 1px 1px rgba(255,255,255,0.7), inset 0 -1px 2px rgba(0,0,0,0.25)';
const RIDGES =
  'repeating-linear-gradient(180deg, rgba(0,0,0,0.28) 0 1px, rgba(255,255,255,0.25) 1px 3px)';

interface FrameProps {
  children: React.ReactNode;
  onCrown: () => void;
  onSide: () => void;
}

function Strap({ top }: { top?: boolean }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: '50%',
        [top ? 'bottom' : 'top']: '88%',
        transform: 'translateX(-50%)',
        width: '62%',
        height: 40,
        background: 'linear-gradient(180deg, #2a2a33, #15151b)',
        borderRadius: top ? '14px 14px 0 0' : '0 0 14px 14px',
        WebkitMaskImage: `linear-gradient(${top ? '0deg' : '180deg'}, #000 0%, transparent 100%)`,
        maskImage: `linear-gradient(${top ? '0deg' : '180deg'}, #000 0%, transparent 100%)`,
        zIndex: 0,
      }}
    />
  );
}

function Crown({
  onCrown,
  onSide,
  top = 62,
  round,
}: {
  onCrown: () => void;
  onSide: () => void;
  top?: number;
  round?: boolean;
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Digital Crown: next screen"
        title="Crown: next screen"
        onClick={onCrown}
        className="active:translate-x-[1px] transition-transform duration-300"
        style={{
          position: 'absolute',
          right: round ? -10 : -9,
          top,
          width: 11,
          height: 46,
          borderRadius: '3px 6px 6px 3px',
          background: `${RIDGES}, ${TITANIUM}`,
          border: 'none',
          boxShadow:
            '2px 2px 4px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.6)',
          padding: 0,
        }}
      />
      <button
        type="button"
        aria-label="Side button: back"
        title="Side button: back"
        onClick={onSide}
        className="active:translate-x-[1px] transition-transform duration-300"
        style={{
          position: 'absolute',
          right: -6,
          top: top + 62,
          width: 7,
          height: 32,
          borderRadius: '2px 5px 5px 2px',
          background: TITANIUM,
          border: 'none',
          boxShadow:
            '1px 2px 3px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.6)',
          padding: 0,
        }}
      />
    </>
  );
}

/** Square natural-titanium case, black glass inside. 240×290 screen. */
export function SquareFrame({ children, onCrown, onSide }: FrameProps) {
  const { w, h } = SIZES.square;
  const bezel = 14;
  return (
    <div
      style={{
        position: 'relative',
        width: w + bezel * 2,
        height: h + bezel * 2,
      }}
    >
      <Strap top />
      <Strap />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 62,
          background: TITANIUM,
          boxShadow: CASE_SHADOW,
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 8,
          borderRadius: 54,
          background: '#020204',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)',
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: bezel,
          top: bezel,
          width: w,
          height: h,
          borderRadius: 46,
          overflow: 'hidden',
          zIndex: 2,
          isolation: 'isolate',
        }}
      >
        {children}
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: bezel,
            top: bezel,
            width: w,
            height: h,
            borderRadius: 46,
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.18)',
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>
          <Crown onCrown={onCrown} onSide={onSide} />
        </div>
      </div>
    </div>
  );
}

/** Round natural-titanium case with 60 ticks and a saffron flower at 12. Ø280 screen. */
export function RoundFrame({ children, onCrown, onSide }: FrameProps) {
  const d = SIZES.round.w;
  const bezel = 16;
  const D = d + bezel * 2;
  const c = D / 2;
  return (
    <div style={{ position: 'relative', width: D, height: D }}>
      <Strap top />
      <Strap />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: TITANIUM,
          boxShadow: CASE_SHADOW,
          zIndex: 1,
        }}
      />
      <svg
        width={D}
        height={D}
        viewBox={`0 0 ${D} ${D}`}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        {Array.from({ length: 60 }, (_, i) => {
          if (i === 0) return null;
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const major = i % 5 === 0;
          const r1 = c - (major ? 11 : 8);
          const r2 = c - 4;
          return (
            <line
              key={i}
              x1={c + Math.cos(a) * r1}
              y1={c + Math.sin(a) * r1}
              x2={c + Math.cos(a) * r2}
              y2={c + Math.sin(a) * r2}
              stroke="rgba(20,20,30,0.55)"
              strokeWidth={major ? 1.3 : 0.7}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: c - 6, top: 2, zIndex: 3 }}>
        <Phool size={12} color={PIGMENTS.kesar} />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 14,
          borderRadius: '50%',
          background: '#020204',
          zIndex: 2,
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: bezel,
          top: bezel,
          width: d,
          height: d,
          borderRadius: '50%',
          overflow: 'hidden',
          zIndex: 3,
          isolation: 'isolate',
        }}
      >
        {children}
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>
          <Crown onCrown={onCrown} onSide={onSide} top={c - 54} round />
        </div>
      </div>
    </div>
  );
}
