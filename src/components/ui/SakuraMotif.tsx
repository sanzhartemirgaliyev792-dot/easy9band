import { useEffect, useRef, useState } from 'react';

export function SakuraPetalMark({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 3C16.2 3.8 19.4 7.8 18.8 12.2C18.3 15.8 14.8 18.5 12 20.5C9.2 18.5 5.7 15.8 5.2 12.2C4.6 7.8 7.8 3.8 10.9 3.1L12 5.4L13.1 3.1Z"
        fill="currentColor"
        opacity="0.9"
      />
    </svg>
  );
}

interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number; // 0.35..1.0 (distant..near)
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  swayPhase: number;
  swayAmp: number;
  hueShift: number;
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  p: PetalParticle,
  isDark: boolean,
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  // 3D tumble foreshortening as the petal catches the breeze
  const scaleY = 0.38 + 0.62 * Math.abs(Math.cos(p.flip));
  const scaleX = 0.72 + 0.28 * Math.abs(Math.sin(p.flip * 0.7));
  ctx.scale(scaleX, scaleY);

  const s = p.size;
  const grad = ctx.createLinearGradient(0, -s, 0, s);
  if (isDark) {
    if (p.hueShift > 0.5) {
      grad.addColorStop(0, 'rgba(255, 214, 226, 0.92)');
      grad.addColorStop(0.55, 'rgba(232, 126, 156, 0.85)');
      grad.addColorStop(1, 'rgba(176, 58, 94, 0.78)');
    } else {
      grad.addColorStop(0, 'rgba(255, 228, 236, 0.88)');
      grad.addColorStop(0.6, 'rgba(219, 112, 147, 0.8)');
      grad.addColorStop(1, 'rgba(154, 46, 80, 0.72)');
    }
  } else {
    if (p.hueShift > 0.5) {
      grad.addColorStop(0, 'rgba(247, 186, 204, 0.92)');
      grad.addColorStop(0.55, 'rgba(209, 88, 124, 0.82)');
      grad.addColorStop(1, 'rgba(163, 44, 80, 0.76)');
    } else {
      grad.addColorStop(0, 'rgba(252, 205, 219, 0.9)');
      grad.addColorStop(0.6, 'rgba(196, 74, 110, 0.78)');
      grad.addColorStop(1, 'rgba(148, 38, 72, 0.7)');
    }
  }

  ctx.globalAlpha = 0.24 + p.depth * 0.62;
  ctx.fillStyle = grad;

  // Organic notched cherry blossom petal silhouette
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(-s * 0.78, s * 0.65, -s * 0.92, -s * 0.32, -s * 0.28, -s * 0.94);
  ctx.quadraticCurveTo(-s * 0.08, -s * 0.98, 0, -s * 0.62);
  ctx.quadraticCurveTo(s * 0.08, -s * 0.98, s * 0.28, -s * 0.94);
  ctx.bezierCurveTo(s * 0.92, -s * 0.32, s * 0.78, s * 0.65, 0, s);
  ctx.closePath();
  ctx.fill();

  // Subtle translucent inner vein highlight for depth
  ctx.strokeStyle = isDark ? 'rgba(255, 238, 243, 0.28)' : 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = Math.max(0.5, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.78);
  ctx.quadraticCurveTo(s * 0.06, 0, 0, -s * 0.45);
  ctx.stroke();

  ctx.restore();
}

/**
 * Живая 60fps-сцена дрейфующих лепестков сакуры (отсылка к Senbonzakura):
 * плавный диагональный ветер, 3D-вращение лепестков, глубина и градиентный свет.
 */
export function SakuraScatterScene({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let particles: PetalParticle[] = [];

    const spawnPetal = (initial: boolean): PetalParticle => {
      const depth = 0.35 + Math.random() * 0.65;
      const size = (4.8 + Math.random() * 5.8) * (0.65 + depth * 0.55);
      // Spawn mostly across top & right edges so petals sweep diagonally right-to-left
      let x: number;
      let y: number;
      if (initial) {
        x = Math.random() * width;
        y = Math.random() * height;
      } else if (Math.random() < 0.65) {
        x = Math.random() * (width + 140);
        y = -size * 2 - Math.random() * 30;
      } else {
        x = width + size * 2 + Math.random() * 40;
        y = Math.random() * height * 0.85;
      }
      return {
        x,
        y,
        vx: -(0.35 + Math.random() * 0.7) * (0.6 + depth * 0.65),
        vy: (0.32 + Math.random() * 0.58) * (0.55 + depth * 0.65),
        size,
        depth,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.022,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.015 + Math.random() * 0.028,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.18 + Math.random() * 0.35,
        hueShift: Math.random(),
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(24, Math.min(54, Math.round((width * height) / 28000)));
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => spawnPetal(true));
      } else if (particles.length < targetCount) {
        while (particles.length < targetCount) particles.push(spawnPetal(true));
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(2.2, (now - lastTime) / 16.667);
      lastTime = now;

      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.swayPhase += 0.018 * dt;
          p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
          p.y += (p.vy + Math.cos(p.swayPhase * 0.7) * 0.12) * dt;
          p.angle += p.spin * dt;
          p.flip += p.flipSpeed * dt;

          if (p.y > height + p.size * 3 || p.x < -p.size * 3) {
            particles[i] = spawnPetal(false);
          }
        }
        drawSakuraPetal(ctx, p, isDark);
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none block w-full h-full ${className}`}
    />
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
