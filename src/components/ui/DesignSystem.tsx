import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ThemeToggleButton } from '../ThemeToggleButton';

export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`font-display text-lg font-semibold tracking-[-0.025em] text-slate-950 dark:text-zinc-50 whitespace-nowrap shrink-0 ${className}`}
    >
      easy<span className="text-blue-700 dark:text-blue-400">9</span>band
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-blue-700 text-white hover:bg-blue-600 active:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500',
  secondary:
    'border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 hover:border-slate-300 dark:border-white/[0.12] dark:bg-[#16181E] dark:text-zinc-100 dark:hover:bg-white/[0.08]',
  ghost:
    'border border-transparent bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white',
  danger:
    'border border-red-600/20 bg-red-600 text-white hover:bg-red-500',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-sm rounded-lg',
  md: 'min-h-[40px] px-4 py-2 text-sm rounded-lg',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm sm:text-base rounded-lg',
};

export function AppButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: AppButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface SurfaceCardProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  contrastMode?: 'black-on-white' | 'white-on-black';
}

export function SurfaceCard({
  children,
  className = '',
  padded = true,
  contrastMode,
}: SurfaceCardProps) {
  const surfaceCls =
    contrastMode === 'white-on-black'
      ? 'border-white/[0.1] bg-[#111317] text-zinc-100'
      : contrastMode === 'black-on-white'
        ? 'border-slate-200 bg-white text-slate-950'
        : 'border-slate-200 bg-white text-slate-950 dark:border-white/[0.1] dark:bg-[#111317] dark:text-zinc-100';

  return (
    <div
      className={`rounded-xl border transition-colors ${padded ? 'p-5 sm:p-6' : ''} ${surfaceCls} ${className}`}
    >
      {children}
    </div>
  );
}

interface AppHeaderProps {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  maxWidthClass?: string;
  contrastMode?: 'black-on-white' | 'white-on-black';
}

export function AppHeader({
  left,
  center,
  right,
  theme,
  onToggleTheme,
  maxWidthClass = 'max-w-[1380px]',
  contrastMode,
}: AppHeaderProps) {
  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const headerCls = isForcedDark
    ? 'border-white/[0.08] bg-[#0A0B0D]/95 text-zinc-100'
    : isForcedLight
      ? 'border-slate-200 bg-white/95 text-slate-950'
      : 'border-slate-200 bg-white/95 text-slate-950 dark:border-white/[0.08] dark:bg-[#0A0B0D]/95 dark:text-zinc-100';

  return (
    <header className={`no-print border-b backdrop-blur-md transition-colors ${headerCls}`}>
      <div
        className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8 h-16`}
      >
        <div className="flex items-center gap-3 shrink-0">
          {left}
          <BrandLogo />
        </div>

        {center && <div className="hidden md:flex items-center justify-center min-w-0">{center}</div>}

        <div className="flex items-center gap-2 shrink-0">
          {right}
          {theme !== undefined && onToggleTheme && (
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
          )}
        </div>
      </div>
    </header>
  );
}

export function LoadingState({
  label = 'Загружаем материалы…',
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10" role="status" aria-live="polite">
      <SurfaceCard className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-700 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-blue-400">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-zinc-100">{label}</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="h-3.5 rounded bg-slate-200/80 dark:bg-white/[0.08] animate-pulse"
              style={{ width: `${Math.max(55, 95 - i * 14)}%` }}
            />
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  tone = 'neutral',
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error';
}) {
  const Icon = tone === 'error' ? AlertCircle : Inbox;
  const iconCls =
    tone === 'error'
      ? 'border-red-500/25 bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400'
      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-300';

  return (
    <div className="mx-auto max-w-xl py-6 text-center space-y-3">
      <div className={`mx-auto flex h-10 w-10 items-center justify-center rounded-lg border ${iconCls}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-950 dark:text-zinc-100">{title}</h2>
        {description && (
          <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">{description}</p>
        )}
      </div>
      {actionLabel && onAction && (
        <div className="pt-1">
          <AppButton variant="primary" size="sm" onClick={onAction}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{actionLabel}</span>
          </AppButton>
        </div>
      )}
    </div>
  );
}

export function PageTransition({
  children,
  transitionKey,
  className = '',
}: {
  children: ReactNode;
  transitionKey: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      key={transitionKey}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
