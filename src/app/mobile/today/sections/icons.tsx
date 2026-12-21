/** Variant C: the one icon lucide-react does not have (a face mask), drawn in lucide's own grid: 24px box, round caps and joins. */

export function MaskIcon({
  size = 20,
  strokeWidth = 1.5,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.5 8.5c2.4 1 4.7 1.5 7.5 1.5s5.1-.5 7.5-1.5v4.2a5.5 5.5 0 0 1-5.5 5.5h-4a5.5 5.5 0 0 1-5.5-5.5Z" />
      <path d="M4.5 10.5H3a1.5 1.5 0 0 0-1.5 1.5v.5A1.5 1.5 0 0 0 3 14h1.5" />
      <path d="M19.5 10.5H21a1.5 1.5 0 0 1 1.5 1.5v.5A1.5 1.5 0 0 1 21 14h-1.5" />
      <path d="M8.5 12.5h7M9 15h6" />
    </svg>
  );
}

/** A window with its sash ajar and two lines of air: the "Windows" tile. Same 24 grid and stroke as the other tile icons. */
export function WindowIcon({
  size = 20,
  strokeWidth = 1.5,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="9.5" y="3" width="11.5" height="18" rx="2" />
      <path d="M15.25 3v18M9.5 12h11.5" />
      <path d="M2.5 9.5h4.5a1.8 1.8 0 1 0-1.7-2.4M2.5 14.5h5.5a1.8 1.8 0 1 1-1.7 2.4" />
    </svg>
  );
}
