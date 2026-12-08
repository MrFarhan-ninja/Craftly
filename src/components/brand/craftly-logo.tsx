import { cn } from "@/lib/utils";

/**
 * Props for {@link CraftlyLogo}.
 *
 * @property className - Extra classes applied to the wrapper.
 * @property showWordmark - Whether to render the "Craftly" text next to the mark.
 */
type CraftlyLogoProps = {
  className?: string;
  showWordmark?: boolean;
};

/**
 * The standalone Craftly glyph (SVG mark) without the wordmark.
 *
 * Inherits color via currentColor.
 */
function CraftlyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Creative C-shaped mark */}
      <path
        d="M36 12.5C32.9 9.4 28.7 7.5 24 7.5C14.9 7.5 7.5 14.9 7.5 24S14.9 40.5 24 40.5C28.7 40.5 32.9 38.6 36 35.5"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Creative spark */}
      <path
        d="M35 17V27M30 22H40"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Small accent */}
      <circle
        cx="36"
        cy="10"
        r="3"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * The Craftly brand logo: glyph mark plus optional wordmark.
 */
export function CraftlyLogo({
  className,
  showWordmark = true,
}: CraftlyLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-foreground",
        className
      )}
    >
      <CraftlyMark className="h-7 w-auto" />

      {showWordmark ? (
        <span className="text-base font-bold tracking-tight">
          Craftly
        </span>
      ) : null}
    </span>
  );
}

export { CraftlyMark };