import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ThemeToggleButton } from '../ThemeToggleButton';

export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`font-display text-lg font-semibold tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC] whitespace-nowrap shrink-0 inline-flex items-baseline ${className}`}
    >
      easy
      <span className="text-[#B83B5E] dark:text-[#E47A96]">9</span>
      band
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
    'border border-[#161616] bg-[#161616] text-[#F6F4F0] hover:border-[#B83B5E] hover:bg-[#B83B5E] active:bg-[#992E4C] dark:border-[#F4F1EC] dark:bg-[#F4F1EC] dark:text-[#0E0E0F] dark:hover:border-[#E47A96] dark:hover:bg-[#E47A96] dark:hover:text-[#0E0E0F]',
  secondary:
    'border border-[#161616]/25 bg-transparent text-[#161616] hover:border-[#161616] hover:bg-[#161616]/[0.05] dark:border-[#F4F1EC]/25 dark:text-[#F4F1EC] dark:hover:border-[#F4F1EC] dark:hover:bg-[#F4F1EC]/[0.08]',
  ghost:
    'border border-transparent bg-transparent text-[#5A5751] hover:text-[#161616] hover:bg-[#161616]/[0.06] dark:text-[#A19D95] dark:hover:text-[#F4F1EC] dark:hover:bg-[#F4F1EC]/[0.08]',
  danger:
    'border border-[#B83B5E] bg-[#B83B5E] text-white hover:bg-[#992E4C] dark:border-[#E47A96] dark:bg-[#E47A96] dark:text-[#0E0E0F]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-4 py-1.5 text-xs tracking-[0.02em] rounded-full',
  md: 'min-h-[40px] px-5 py-2 text-sm rounded-full',
  lg: 'min-h-[46px] px-6 py-2.5 text-sm sm:text-[15px] rounded-full',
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
      className={`apple-press inline-flex items-center justify-center gap-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F4F0] dark:focus-visible:ring-[#E47A96] dark:focus-visible:ring-offset-[#0E0E0F] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer select-none ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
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
      ? 'border-[#F4F1EC]/16 bg-[#151517] text-[#F4F1EC]'
      : contrastMode === 'black-on-white'
        ? 'border-[#D6D2C9] bg-[#FCFBF8] text-[#161616]'
        : 'border-[#D6D2C9] bg-[#FCFBF8] text-[#161616] dark:border-[#F4F1EC]/14 dark:bg-[#151517] dark:text-[#F4F1EC]';

  return (
    <div
      className={`rounded-none border transition-colors ${padded ? 'p-5 sm:p-6' : ''} ${surfaceCls} ${className}`}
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
    ? 'border-[#F4F1EC]/20 bg-[#0E0E0F]/95 text-[#F4F1EC]'
    : isForcedLight
      ? 'border-[#161616] bg-[#F6F4F0]/95 text-[#161616]'
      : 'border-[#161616] bg-[#F6F4F0]/95 text-[#161616] dark:border-[#F4F1EC]/22 dark:bg-[#0E0E0F]/95 dark:text-[#F4F1EC]';

  return (
    <header className={`no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${headerCls}`}>
      <div
        className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8 h-14`}
      >
        <div className="flex items-center gap-3 shrink-0">
          {left}
          <BrandLogo />
        </div>

        {center && <div className="hidden md:flex items-center justify-center min-w-0">{center}</div>}

        <div className="flex items-center gap-2.5 shrink-0">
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
          <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#D6D2C9] bg-[#EDEAE3] text-[#B83B5E] dark:border-[#F4F1EC]/16 dark:bg-[#1D1D20] dark:text-[#E47A96]">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <p className="text-sm sm:text-base font-medium text-[#161616] dark:text-[#F4F1EC]">{label}</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="h-3 bg-[#D6D2C9]/70 dark:bg-[#F4F1EC]/10 animate-pulse"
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
      ? 'border-[#B83B5E]/40 bg-[#B83B5E]/[0.07] text-[#B83B5E] dark:border-[#E47A96]/40 dark:bg-[#E47A96]/10 dark:text-[#E47A96]'
      : 'border-[#D6D2C9] bg-[#EDEAE3] text-[#5A5751] dark:border-[#F4F1EC]/16 dark:bg-[#1D1D20] dark:text-[#A19D95]';

  return (
    <div className="mx-auto max-w-xl py-6 text-center space-y-3">
      <div className={`mx-auto flex h-10 w-10 items-center justify-center border ${iconCls}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[#161616] dark:text-[#F4F1EC]">{title}</h2>
        {description && (
          <p className="text-sm text-[#5A5751] dark:text-[#A19D95] leading-relaxed">{description}</p>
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
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
