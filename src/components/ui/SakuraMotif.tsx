/**
 * Minimal architectural monochrome geometric mark (replaces legacy sakura motifs).
 * Exports keep their original symbol names for compatibility across modules.
 */
export function SakuraPetalMark({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="8"
        y="1.5"
        width="9"
        height="9"
        transform="rotate(45 8 1.5)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function SakuraScatterScene({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full ${className}`}
    />
  );
}

export function SakuraBranchAccent({ className = '' }: { className?: string }) {
  return <SakuraScatterScene className={className} />;
}

export function SakuraCelebrationBurst(_props: { active: boolean }) {
  return null;
}
