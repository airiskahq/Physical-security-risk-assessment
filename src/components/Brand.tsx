export function BrandMark({ accent = "#D97757", ink = "currentColor", size = 34 }: { accent?: string; ink?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="15" fill="none" stroke={ink} strokeWidth="1.8" />
      <circle cx="17" cy="17" r="4.5" fill={accent} />
      <ellipse cx="17" cy="17" rx="15" ry="6" fill="none" stroke={ink} strokeWidth="1.4" transform="rotate(-30 17 17)" />
    </svg>
  );
}
