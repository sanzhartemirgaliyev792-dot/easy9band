import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ThemeToggleButton } from '../ThemeToggleButton';

/**
 * Stacked 2×2 geometric monogram echoing the reference "TU / RA" mark:
 * E 9
 * B D
 */
export function BrandLogo({
  className = '',
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none ${className}`}>
      <span
        aria-hidden="true"
        className="font-display inline-grid grid-cols-2 gap-x-[3px] gap-y-[1px] text-[11px] font-extrabold leading-[0.95] tracking-[0.06em] text-[#17181B] dark:text-[#ECEEEF]"
      >
        <span>E</span>
        <span>9</span>
        <span>B</span>
        <span>D</span>
      </span>
      {showWordmark && (
        <span className="font-display text-[11px] font-semibold uppercase tracking-[0.26em] text-[#5C606A] dark:text-[#8E929C] hidden sm:inline">
          easy9band
        </span>
      )}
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
    'studio-btn-shadow border border-[#17181B] bg-[#17181B] text-[#F2F3F5] hover:bg-[#2C2F36] hover:border-[#2C2F36] dark:border-[#ECEEEF]/16 dark:bg-[#22242A] dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF] dark:hover:text-[#141518] dark:hover:border-[#ECEEEF]',
  secondary:
    'border border-[#17181B]/20 bg-transparent text-[#17181B] hover:border-[#17181B] hover:bg-[#17181B]/[0.05] dark:border-[#ECEEEF]/15 dark:bg-transparent dark:text-[#D5D8DE] dark:hover:border-[#ECEEEF]/50 dark:hover:text-[#FFFFFF] dark:hover:bg-[#ECEEEF]/[0.05]',
  ghost:
    'border border-transparent bg-transparent text-[#5C606A] hover:text-[#17181B] hover:bg-[#17181B]/[0.05] dark:text-[#8E929C] dark:hover:text-[#ECEEEF] dark:hover:bg-[#ECEEEF]/[0.06]',
  danger:
    'border border-[#9E3545] bg-[#9E3545] text-white hover:bg-[#842B39] dark:border-[#C95C6B]/60 dark:bg-[#C95C6B]/20 dark:text-[#F5B8C0] dark:hover:bg-[#C95C6B] dark:hover:text-[#141518]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] rounded-[3px]',
  md: 'min-h-[42px] px-5 py-2 text-[11px] uppercase tracking-[0.18em] rounded-[3px]',
  lg: 'min-h-[48px] px-7 py-3 text-[11px] sm:text-xs uppercase tracking-[0.2em] rounded-[3px]',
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
      className={`apple-press font-display inline-flex items-center justify-center gap-2.5 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17181B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F3F5] dark:focus-visible:ring-[#ECEEEF] dark:focus-visible:ring-offset-[#17181B] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer select-none ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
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
      ? 'border-[#ECEEEF]/10 bg-[#1D1F23] text-[#ECEEEF]'
      : contrastMode === 'black-on-white'
        ? 'border-[#17181B]/12 bg-white text-[#17181B]'
        : 'border-[#17181B]/10 bg-white text-[#17181B] dark:border-[#ECEEEF]/[0.07] dark:bg-[#1D1F23] dark:text-[#ECEEEF]';

  return (
    <div
      className={`studio-panel rounded-[4px] border transition-colors ${padded ? 'p-5 sm:p-7' : ''} ${surfaceCls} ${className}`}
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
    ? 'border-[#ECEEEF]/[0.07] bg-[#16171A]/88 text-[#ECEEEF]'
    : isForcedLight
      ? 'border-[#17181B]/10 bg-[#F2F3F5]/88 text-[#17181B]'
      : 'border-[#17181B]/8 bg-[#F2F3F5]/88 text-[#17181B] dark:border-[#ECEEEF]/[0.07] dark:bg-[#16171A]/85 dark:text-[#ECEEEF]';

  return (
    <header className={`no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${headerCls}`}>
      <div
        className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-4 sm:gap-8 px-5 sm:px-8 h-16`}
      >
        <div className="flex items-center gap-4 shrink-0">
          {left}
          <BrandLogo />
        </div>

        {center && <div className="hidden md:flex items-center justify-center min-w-0">{center}</div>}

        <div className="flex items-center gap-3 shrink-0">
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
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-[#17181B]/12 bg-[#ECEEF1] text-[#17181B] dark:border-[#ECEEEF]/12 dark:bg-[#141518] dark:text-[#ECEEEF]">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <p className="font-display text-xs uppercase tracking-[0.16em] font-semibold text-[#17181B] dark:text-[#ECEEEF]">
            {label}
          </p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="h-2.5 bg-[#17181B]/10 dark:bg-[#ECEEEF]/10 animate-pulse"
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
      ? 'border-[#C95C6B]/40 bg-[#C95C6B]/10 text-[#C95C6B]'
      : 'border-[#17181B]/14 bg-[#ECEEF1] text-[#5C606A] dark:border-[#ECEEEF]/12 dark:bg-[#141518] dark:text-[#989CA6]';

  return (
    <div className="mx-auto max-w-xl py-8 text-center space-y-3.5">
      <div className={`mx-auto flex h-10 w-10 items-center justify-center rounded-[3px] border ${iconCls}`}>
        <Icon className="h-4 w-4" strokeWidth={1.6} />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-display text-sm uppercase tracking-[0.14em] font-bold text-[#17181B] dark:text-[#ECEEEF]">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed">{description}</p>
        )}
      </div>
      {actionLabel && onAction && (
        <div className="pt-2">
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
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
