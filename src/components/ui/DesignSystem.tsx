import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ThemeToggleButton } from '../ThemeToggleButton';
import { FocusModeButton } from '../FocusModeControls';
import { useFocusMode } from '../../lib/focusMode';

/**
 * Quiet academic mark: minimal exam sheet outline with a single carmine examiner tick
 * paired with the clean sentence-case easy9band wordmark.
 */
export function BrandLogo({
  className = '',
  showWordmark = true,
  href,
  onClick,
}: {
  className?: string;
  showWordmark?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE]"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect
            x="2.25"
            y="2.25"
            width="11.5"
            height="11.5"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M5 6.2H11M5 9.2H8.4"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M9.7 10.6L11.8 8.5"
            stroke="var(--accent-primary)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-sans text-[16px] font-semibold tracking-[-0.01em] leading-none text-[#1F1B16] dark:text-[#EFE9DE]">
          easy9band
        </span>
      )}
    </>
  );

  const sharedCls = `inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D22] dark:focus-visible:ring-[#DF6C70] ${className}`;

  if (href) {
    return (
      <a href={href} className={sharedCls} aria-label="easy9band — На главную">
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${sharedCls} cursor-pointer`}>
        {inner}
      </button>
    );
  }

  return <span className={sharedCls}>{inner}</span>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'studio-btn-shadow border border-transparent bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-[#FFFFFF]',
  secondary:
    'border border-[#1F1B16]/18 bg-[#FDFBF7] text-[#1F1B16] hover:bg-[#EFE9DF] hover:border-[#1F1B16]/32 dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421] dark:hover:border-[#EFE9DE]/30',
  ghost:
    'border border-transparent bg-transparent text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421]',
  danger:
    'border border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7] hover:bg-[#741519] dark:border-[#DF6C70]/50 dark:bg-[#DF6C70]/16 dark:text-[#F5B4B7] dark:hover:bg-[#DF6C70] dark:hover:text-[#161513]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px] rounded-[8px]',
  md: 'h-10 px-4 text-[14px] rounded-[8px]',
  lg: 'h-11 px-5 text-[14px] rounded-[8px]',
};

export function AppButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: AppButtonProps) {
  // Avoid emitting `inline-flex` when caller passes responsive `hidden ...` so Tailwind v4 cascade doesn't override `hidden`
  const displayCls = /(?:^|\s)hidden(?:\s|$)/.test(className) ? '' : 'inline-flex';
  return (
    <button
      type={type}
      className={`apple-press font-sans ${displayCls} items-center justify-center gap-2 font-medium leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D22] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EE] dark:focus-visible:ring-[#DF6C70] dark:focus-visible:ring-offset-[#161513] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer select-none ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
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
      ? 'border-[#EFE9DE]/12 bg-[#1C1A18] text-[#EFE9DE]'
      : contrastMode === 'black-on-white'
        ? 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16]'
        : 'border-[#1F1B16]/12 bg-[#FDFBF7] text-[#1F1B16] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] dark:text-[#EFE9DE]';

  return (
    <div
      className={`studio-panel rounded-[10px] border transition-colors ${padded ? 'p-5 sm:p-7' : ''} ${surfaceCls} ${className}`}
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
  const { isFocusMode } = useFocusMode();
  if (isFocusMode) return null;

  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const headerCls = isForcedDark
    ? 'border-[#EFE9DE]/10 bg-[#161513]/90 text-[#EFE9DE]'
    : isForcedLight
      ? 'border-[#1F1B16]/10 bg-[#F7F4EE]/90 text-[#1F1B16]'
      : 'border-[#1F1B16]/10 bg-[#F7F4EE]/90 text-[#1F1B16] dark:border-[#EFE9DE]/10 dark:bg-[#161513]/90 dark:text-[#EFE9DE]';

  return (
    <header className={`no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${headerCls}`}>
      <div
        className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-2 sm:gap-6 px-3 sm:px-8 h-16`}
      >
        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 min-w-0">
          {left}
          <BrandLogo className={right ? '[&>span:last-child]:hidden [&>span:last-child]:sm:inline' : ''} />
        </div>

        {center && <div className="hidden lg:flex items-center justify-center min-w-0">{center}</div>}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {right}
          <FocusModeButton contrastMode={contrastMode} />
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
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#1F1B16]/12 bg-[#EFE9DF] text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#262421] dark:text-[#EFE9DE]">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <p className="text-sm font-medium text-[#1F1B16] dark:text-[#EFE9DE]">{label}</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="h-2.5 rounded-[3px] bg-[#1F1B16]/10 dark:bg-[#EFE9DE]/10"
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
      ? 'border-[#8F1D22]/30 bg-[#8F1D22]/10 text-[#8F1D22] dark:border-[#DF6C70]/40 dark:bg-[#DF6C70]/12 dark:text-[#DF6C70]'
      : 'border-[#1F1B16]/14 bg-[#EFE9DF] text-[#584F45] dark:border-[#EFE9DE]/12 dark:bg-[#262421] dark:text-[#ADA69B]';

  return (
    <div className="mx-auto max-w-xl py-8 text-center space-y-3.5">
      <div className={`mx-auto flex h-10 w-10 items-center justify-center rounded-[8px] border ${iconCls}`}>
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-editorial text-xl font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-[#584F45] dark:text-[#ADA69B] leading-relaxed">{description}</p>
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
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
