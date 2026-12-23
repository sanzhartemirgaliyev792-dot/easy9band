import { useEffect, useState } from 'react';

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
  { x: 76, y: 68, scale: 1.15, rotate: -26, opacity: 0.56 },
  { x: 148, y: 118, scale: 0.8, rotate: 18, opacity: 0.38 },
  { x: 54, y: 172, scale: 0.95, rotate: -48, opacity: 0.48, accent: true },
  { x: 186, y: 208, scale: 0.68, rotate: 34, opacity: 0.3 },
  { x: 102, y: 274, scale: 1.2, rotate: -14, opacity: 0.46 },
  { x: 214, y: 312, scale: 0.72, rotate: 42, opacity: 0.28 },
  { x: 40, y: 324, scale: 0.82, rotate: -62, opacity: 0.34 },
  { x: 172, y: 46, scale: 0.6, rotate: 12, opacity: 0.26 },
  { x: 256, y: 84, scale: 0.62, rotate: -34, opacity: 0.24 },
  // Правый фланг — чуть более плотный вихрь рассеивания
  { x: 964, y: 58, scale: 1.22, rotate: 24, opacity: 0.58, accent: true },
  { x: 888, y: 94, scale: 0.88, rotate: -18, opacity: 0.42 },
  { x: 1028, y: 128, scale: 1.02, rotate: 46, opacity: 0.48 },
  { x: 834, y: 148, scale: 0.7, rotate: -38, opacity: 0.3 },
  { x: 936, y: 196, scale: 0.96, rotate: 14, opacity: 0.46 },
  { x: 1054, y: 224, scale: 0.78, rotate: -52, opacity: 0.38 },
  { x: 878, y: 266, scale: 1.14, rotate: 32, opacity: 0.5, accent: true },
  { x: 992, y: 306, scale: 0.82, rotate: -22, opacity: 0.4 },
  { x: 816, y: 326, scale: 0.64, rotate: 54, opacity: 0.26 },
  { x: 930, y: 346, scale: 0.72, rotate: -40, opacity: 0.32 },
  { x: 786, y: 66, scale: 0.58, rotate: 16, opacity: 0.24 },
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

const CELEBRATION_PETALS = [
  { left: '8%', delay: '0ms', duration: '2100ms', scale: 1.0, rot: '-20deg' },
  { left: '16%', delay: '140ms', duration: '2350ms', scale: 0.78, rot: '25deg' },
  { left: '25%', delay: '60ms', duration: '2200ms', scale: 1.15, rot: '-35deg' },
  { left: '34%', delay: '220ms', duration: '2450ms', scale: 0.85, rot: '18deg' },
  { left: '44%', delay: '100ms', duration: '2150ms', scale: 0.92, rot: '-12deg' },
  { left: '53%', delay: '260ms', duration: '2400ms', scale: 1.1, rot: '38deg' },
  { left: '62%', delay: '80ms', duration: '2250ms', scale: 0.75, rot: '-28deg' },
  { left: '71%', delay: '180ms', duration: '2300ms', scale: 1.05, rot: '14deg' },
  { left: '80%', delay: '40ms', duration: '2100ms', scale: 0.88, rot: '-42deg' },
  { left: '88%', delay: '200ms', duration: '2450ms', scale: 1.12, rot: '22deg' },
  { left: '94%', delay: '120ms', duration: '2200ms', scale: 0.72, rot: '-18deg' },
];

/**
 * Однократная волна лепестков сакуры при достижении целевого Band (2.6 с, без бесконечного цикла).
 */
export function SakuraCelebrationBurst({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(active);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 2750);
    return () => window.clearTimeout(t);
  }, [active]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-20"
    >
      {CELEBRATION_PETALS.map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 18 20"
          className="sakura-burst-petal absolute -top-5 text-[#B83B5E] dark:text-[#E47A96]"
          style={
            {
              left: p.left,
              width: `${Math.round(14 * p.scale)}px`,
              height: `${Math.round(16 * p.scale)}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              '--burst-rot': p.rot,
            } as React.CSSProperties
          }
        >
          <path
            d="M9 1C13.8 1.8 17.2 6.2 16.6 10.8C16.1 14.6 12.2 17.2 9 19C5.8 17.2 1.9 14.6 1.4 10.8C0.8 6.2 4.2 1.8 7.8 1.1L9 3.4L10.2 1.1Z"
            fill="currentColor"
          />
        </svg>
      ))}
    </div>
  );
}
