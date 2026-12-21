/** Loading shimmer in the final layout (three route rows, the verdict line), so nothing shifts when routes land. */
import { SP, COLORS } from '../theme';
import { ROW } from './strip';

const CSS = `
  @keyframes v3RtShim { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
  @media (prefers-reduced-motion: no-preference) { .v3-rt-shim { animation: v3RtShim 1.6s linear infinite; } }
`;

export function Shim({
  w,
  h,
  r = 6,
}: {
  w: number | string;
  h: number;
  r?: number;
}) {
  return (
    <span
      style={{
        position: 'relative',
        overflow: 'hidden',
        width: w,
        height: h,
        borderRadius: r,
        background: 'rgba(16,22,43,0.06)',
        display: 'block',
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden="true"
        className="v3-rt-shim"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)',
        }}
      />
    </span>
  );
}

export function StripSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <style>{CSS}</style>
      {[
        { name: 84, air: 150, bar: '100%' },
        { name: 64, air: 138, bar: '88%' },
        { name: 96, air: 144, bar: '94%' },
      ].map((row, i) => (
        <div
          key={i}
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: ROW.radio + 'px minmax(0, 1fr)',
            columnGap: ROW.colGap,
            alignItems: 'start',
            padding: ROW.padY + 'px 0',
          }}
        >
          {i > 0 && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                left: ROW.radio + ROW.colGap,
                right: 0,
                height: 1,
                background: COLORS.hairline,
              }}
            />
          )}
          <Shim w={ROW.radio} h={ROW.radio} r={ROW.radio} />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: ROW.line1,
              }}
            >
              <Shim w={row.name} h={14} />
              <Shim w={52} h={16} />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                height: ROW.line2,
              }}
            >
              <Shim w={row.air} h={11} />
            </div>
            <div style={{ marginTop: ROW.gap }}>
              <Shim w={row.bar} h={ROW.bar} r={3} />
            </div>
          </div>
        </div>
      ))}
      {/* The verdict: two lines of 15 px text on a 22.5 px line. */}
      <div
        style={{
          marginTop: SP.sm,
          height: 45,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <Shim w="94%" h={12} />
        <Shim w="62%" h={12} />
      </div>
    </div>
  );
}
