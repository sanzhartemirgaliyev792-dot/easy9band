export function SakuraPetalMark({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2.5C13.8 5.2 14.3 8.1 12.9 10.6C15.5 9.2 18.4 9.5 21 11.4C18.5 13.4 15.6 14 13.1 12.7C14.7 15.2 14.5 18.1 12.8 20.8C10.8 18.3 10.2 15.4 11.4 12.9C8.8 14.4 5.9 14.2 3.2 12.5C5.6 10.4 8.5 9.7 11.1 10.9C9.6 8.3 9.8 5.3 12 2.5Z"
        fill="currentColor"
        opacity="0.88"
      />
      <circle cx="12" cy="11.7" r="1.35" fill="var(--surface-canvas)" />
    </svg>
  );
}

export function SakuraBranchAccent({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <div className="relative w-full h-full">
      {/* Minimal ink twig & three quiet sakura blossoms */}
      <svg
        viewBox="0 0 360 180"
        fill="none"
        className="w-full h-full"
      >
        {/* Delicate sumi-ink architectural branch line */}
        <path
          d="M362 18C316 32 276 52 232 62C196 70 158 68 122 86"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
          className="text-[#161616]/25 dark:text-[#F4F1EC]/25"
        />
        <path
          d="M276 46C256 30 236 22 214 20"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeLinecap="round"
          className="text-[#161616]/20 dark:text-[#F4F1EC]/20"
        />
        <path
          d="M224 63C206 79 194 94 186 112"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeLinecap="round"
          className="text-[#161616]/20 dark:text-[#F4F1EC]/20"
        />

        {/* Blossom 1 (primary) */}
        <g transform="translate(232 58)" className="text-[#D98299] dark:text-[#E47A96]">
          <path d="M0 -13C4 -9 4.5 -3.5 1.2 -0.6C-1.8 -3.5 -2 -9 0 -13Z" fill="currentColor" opacity="0.45" />
          <path d="M12.5 -4C9.5 0.5 4.5 2 0.8 -0.2C2.8 -3.5 8 -5 12.5 -4Z" fill="currentColor" opacity="0.4" />
          <path d="M7.5 10.5C3.5 9.2 0.2 5.4 0.4 1.1C4.1 1.6 7.4 6 7.5 10.5Z" fill="currentColor" opacity="0.5" />
          <path d="M-8 10C-7.8 5.5 -4.6 1.5 -0.8 1C-0.5 5.3 -3.7 9 -8 10Z" fill="currentColor" opacity="0.38" />
          <path d="M-12.5 -4.2C-7.8 -5.2 -3 -3.4 -1 -0.2C-4.8 1.9 -9.8 0.3 -12.5 -4.2Z" fill="currentColor" opacity="0.44" />
          <circle cx="0" cy="0" r="1.8" fill="#B83B5E" opacity="0.7" />
        </g>

        {/* Blossom 2 (upper branch) */}
        <g transform="translate(212 20) scale(0.72)" className="text-[#D98299] dark:text-[#E47A96]">
          <path d="M0 -13C4 -9 4.5 -3.5 1.2 -0.6C-1.8 -3.5 -2 -9 0 -13Z" fill="currentColor" opacity="0.42" />
          <path d="M12.5 -4C9.5 0.5 4.5 2 0.8 -0.2C2.8 -3.5 8 -5 12.5 -4Z" fill="currentColor" opacity="0.36" />
          <path d="M7.5 10.5C3.5 9.2 0.2 5.4 0.4 1.1C4.1 1.6 7.4 6 7.5 10.5Z" fill="currentColor" opacity="0.45" />
          <path d="M-8 10C-7.8 5.5 -4.6 1.5 -0.8 1C-0.5 5.3 -3.7 9 -8 10Z" fill="currentColor" opacity="0.35" />
          <path d="M-12.5 -4.2C-7.8 -5.2 -3 -3.4 -1 -0.2C-4.8 1.9 -9.8 0.3 -12.5 -4.2Z" fill="currentColor" opacity="0.4" />
          <circle cx="0" cy="0" r="1.6" fill="#B83B5E" opacity="0.65" />
        </g>

        {/* Blossom 3 (small bud) */}
        <g transform="translate(186 112) scale(0.6)" className="text-[#D98299] dark:text-[#E47A96]">
          <path d="M0 -12C3.8 -8.2 4 -3.2 1 -0.5C-1.6 -3.2 -1.8 -8.2 0 -12Z" fill="currentColor" opacity="0.48" />
          <path d="M11 -3.5C8.5 0.5 4 1.8 0.6 -0.1C2.5 -3.1 7 -4.4 11 -3.5Z" fill="currentColor" opacity="0.38" />
          <path d="M-10.5 -3.8C-6.8 -4.7 -2.5 -3 -0.8 -0.1C-4.2 1.7 -8.5 0.2 -10.5 -3.8Z" fill="currentColor" opacity="0.42" />
          <circle cx="0" cy="0" r="1.5" fill="#B83B5E" opacity="0.6" />
        </g>

        {/* Resting fallen single petals */}
        <path
          d="M148 92C153 87 159 88 161 93C156 96 151 96 148 92Z"
          fill="currentColor"
          className="text-[#D98299]/55 dark:text-[#E47A96]/45"
        />
        <path
          d="M278 96C282 91 288 92 290 97C285 100 280 99 278 96Z"
          fill="currentColor"
          className="text-[#D98299]/45 dark:text-[#E47A96]/35"
        />
      </svg>

      {/* Three quiet drifting petals (reduced-motion safe) */}
      <svg
        viewBox="0 0 18 12"
        className="sakura-petal-drift absolute top-4 right-20 w-3.5 h-2.5 text-[#D98299] dark:text-[#E47A96]"
        style={{ '--petal-duration': '15s', '--petal-delay': '0s' } as React.CSSProperties}
      >
        <path
          d="M1 6C4.5 1 12.5 1 16.5 5.5C13 10.5 5 10.5 1 6Z"
          fill="currentColor"
        />
      </svg>
      <svg
        viewBox="0 0 18 12"
        className="sakura-petal-drift absolute top-8 right-40 w-3 h-2 text-[#D98299] dark:text-[#E47A96]"
        style={{ '--petal-duration': '19s', '--petal-delay': '-7s' } as React.CSSProperties}
      >
        <path
          d="M1 6C4.5 1 12.5 1 16.5 5.5C13 10.5 5 10.5 1 6Z"
          fill="currentColor"
        />
      </svg>
      <svg
        viewBox="0 0 18 12"
        className="sakura-petal-drift absolute top-2 right-10 w-2.5 h-2 text-[#B83B5E]/70 dark:text-[#E47A96]"
        style={{ '--petal-duration': '22s', '--petal-delay': '-13s' } as React.CSSProperties}
      >
        <path
          d="M1 6C4.5 1 12.5 1 16.5 5.5C13 10.5 5 10.5 1 6Z"
          fill="currentColor"
        />
      </svg>
      </div>
    </div>
  );
}
