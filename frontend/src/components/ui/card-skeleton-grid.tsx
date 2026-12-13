interface CardSkeletonGridProps {
  /** Announced to screen readers while the placeholders show. */
  label: string;
  count?: number;
}

/** Pulsing placeholder cards, laid out like the real card grids. */
export default function CardSkeletonGrid({
  label,
  count = 6,
}: CardSkeletonGridProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <ul aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            data-testid="skeleton-card"
            className="h-56 animate-pulse rounded-2xl border border-border bg-surface p-6"
          >
            <div className="h-5 w-24 rounded-full bg-surface-hover" />
            <div className="mt-6 h-6 w-3/4 rounded bg-surface-hover" />
            <div className="mt-4 h-4 w-1/2 rounded bg-surface-hover" />
            <div className="mt-2 h-4 w-2/3 rounded bg-surface-hover" />
            <div className="mt-8 h-10 w-full rounded-lg bg-surface-hover" />
          </li>
        ))}
      </ul>
    </div>
  );
}
