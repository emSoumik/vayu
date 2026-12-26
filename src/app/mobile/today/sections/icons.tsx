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
