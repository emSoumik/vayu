/** Loading shimmer in the final layout (three picks, the street), so nothing shifts when routes land. */
import { SP } from '../theme';

const CSS = `
  @keyframes rtShim { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
  @media (prefers-reduced-motion: no-preference) { .rt-shim { animation: rtShim 1.6s linear infinite; } }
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
        className="rt-shim"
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

/** The loading shape of the picks and the street under them, so nothing shifts when routes land. */
export function PicksSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <style>{CSS}</style>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: SP.md,
          padding: '12px 0 40px',
        }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'grid', gap: 10, padding: '0 8px' }}>
            <Shim w={62} h={22} />
            <Shim w="80%" h={12} />
          </div>
        ))}
      </div>
      <div style={{ aspectRatio: '350 / 108' }}>
        <Shim w="100%" h={108} r={20} />
      </div>
    </div>
  );
}
