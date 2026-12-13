import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  /** An optional next step, such as a link. */
  children?: ReactNode;
}

export default function EmptyState({
  icon: Icon,
  message,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-hover text-accent">
        <Icon size={28} aria-hidden="true" />
      </span>
      <p role="status" className="mt-5 text-foreground-secondary">
        {message}
      </p>
      {children}
    </div>
  );
}
