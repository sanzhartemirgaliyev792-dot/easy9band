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

/**
 * Спокойная атмосферная композиция рассеянных лепестков сакуры (отсылка к Senbonzakura —
 * «тысяча лепестков» без мечей и персонажей). Центр намеренно оставлен пустым для типографики.
 */
const PETAL_FIELD: {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
  accent?: boolean;
}[] = [
  // Левый фланг — мягкий диагональный шлейф
  { x: 64, y: 74, scale: 1.05, rotate: -26, opacity: 0.42 },
  { x: 118, y: 128, scale: 0.72, rotate: 18, opacity: 0.28 },
  { x: 42, y: 176, scale: 0.85, rotate: -48, opacity: 0.34, accent: true },
  { x: 146, y: 214, scale: 0.62, rotate: 34, opacity: 0.22 },
  { x: 82, y: 278, scale: 1.15, rotate: -14, opacity: 0.36 },
  { x: 184, y: 318, scale: 0.68, rotate: 42, opacity: 0.2 },
  { x: 28, y: 332, scale: 0.78, rotate: -62, opacity: 0.26 },
  { x: 126, y: 48, scale: 0.54, rotate: 12, opacity: 0.18 },
  { x: 212, y: 86, scale: 0.58, rotate: -34, opacity: 0.16 },
  // Правый фланг — чуть более плотный вихрь рассеивания
  { x: 964, y: 58, scale: 1.18, rotate: 24, opacity: 0.46, accent: true },
  { x: 896, y: 94, scale: 0.82, rotate: -18, opacity: 0.32 },
  { x: 1024, y: 128, scale: 0.96, rotate: 46, opacity: 0.38 },
  { x: 842, y: 148, scale: 0.64, rotate: -38, opacity: 0.22 },
  { x: 938, y: 196, scale: 0.9, rotate: 14, opacity: 0.35 },
  { x: 1054, y: 224, scale: 0.7, rotate: -52, opacity: 0.28 },
  { x: 882, y: 266, scale: 1.08, rotate: 32, opacity: 0.4, accent: true },
  { x: 992, y: 306, scale: 0.76, rotate: -22, opacity: 0.3 },
  { x: 816, y: 326, scale: 0.58, rotate: 54, opacity: 0.18 },
  { x: 930, y: 348, scale: 0.66, rotate: -40, opacity: 0.24 },
  { x: 782, y: 66, scale: 0.52, rotate: 16, opacity: 0.16 },
];

export function SakuraScatterScene({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 1120 380"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        {/* Тонкие воздушные линии потока на флангах */}
        <path
          d="M-20 268C95 242 175 204 252 154"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          className="text-[#161616]/[0.07] dark:text-[#F4F1EC]/[0.07]"
        />
        <path
          d="M846 296C942 246 1028 188 1140 120"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          className="text-[#161616]/[0.08] dark:text-[#F4F1EC]/[0.08]"
        />
        <path
          d="M892 340C978 298 1054 254 1140 202"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeLinecap="round"
          className="text-[#B83B5E]/[0.14] dark:text-[#E47A96]/[0.14]"
        />

        {/* Рассеянные лепестки с классической выемкой сакуры */}
        {PETAL_FIELD.map((p, idx) => (
          <g
            key={idx}
            transform={`translate(${p.x} ${p.y}) rotate(${p.rotate}) scale(${p.scale})`}
            opacity={p.opacity}
            className={
              p.accent
                ? 'text-[#B83B5E] dark:text-[#E47A96]'
                : 'text-[#D47A92] dark:text-[#E47A96]'
            }
          >
            <path
              d="M0 -8C4.8 -7.2 8.2 -2.8 7.6 1.8C7.1 5.6 3.2 8.2 0 10C-3.2 8.2 -7.1 5.6 -7.6 1.8C-8.2 -2.8 -4.8 -7.2 -1.2 -7.9L0 -5.6L1.2 -7.9Z"
              fill="currentColor"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SakuraBranchAccent({ className = '' }: { className?: string }) {
  return <SakuraScatterScene className={className} />;
}
