import React from 'react';

export type PanelRadius = 'md' | 'lg' | 'xl';

const PANEL_RADIUS_CLASS: Record<PanelRadius, string> = {
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  xl: 'rounded-3xl',
};

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  radius?: PanelRadius;
  header?: React.ReactNode;
  headerClassName?: string;
}

export const Panel: React.FC<PanelProps> = ({
  radius = 'xl',
  header,
  headerClassName = '',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`chunky-panel ${PANEL_RADIUS_CLASS[radius]} overflow-hidden flex flex-col ${className}`}
      {...rest}
    >
      {header && (
        <div className={`chunky-header px-5 py-3.5 shrink-0 ${headerClassName}`}>
          {header}
        </div>
      )}
      {children}
    </div>
  );
};

export type CardTone = 'default' | 'subtle' | 'gold' | 'success' | 'danger' | 'info' | 'mythic';

const CARD_TONE_CLASS: Record<CardTone, string> = {
  default: 'bg-[#3B2616] border-[#6E4B2E]',
  subtle: 'bg-[#332012] border-[#5D3F27]',
  gold: 'bg-[#422B14] border-[#F5B731]/75',
  success: 'bg-[#1D3B26] border-[#3DDC6B]/70',
  danger: 'bg-[#441E1C] border-[#FF5A5F]/70',
  info: 'bg-[#1C3346] border-[#4DB8FF]/70',
  mythic: 'bg-[#372244] border-[#D58CFF]/70',
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  radius?: PanelRadius;
}

export const Card: React.FC<CardProps> = ({
  tone = 'default',
  radius = 'lg',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`chunky-card ${PANEL_RADIUS_CLASS[radius]} ${CARD_TONE_CLASS[tone]} text-[#FFF4D6] ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export type ButtonVariant = 'primary' | 'buy' | 'danger' | 'ghost' | 'info';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-[13px] rounded-xl',
  md: 'px-4 py-2 text-[14px] rounded-xl',
  lg: 'px-5 py-2.5 text-[15px] rounded-2xl',
};

const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#55E880] to-[#3DDC6B] border-2 border-[#186A31] border-b-4 text-[#0A2413] shadow-[0_3px_10px_rgba(61,220,107,0.28),inset_0_1px_0_rgba(255,255,255,0.48)] hover:brightness-105',
  buy:
    'bg-gradient-to-b from-[#FFD85E] to-[#FFC83D] border-2 border-[#8F5300] border-b-4 text-[#1E1108] shadow-[0_3px_10px_rgba(255,200,61,0.28),inset_0_1px_0_rgba(255,255,255,0.52)] hover:brightness-105',
  danger:
    'bg-gradient-to-b from-[#E53E45] to-[#C92A30] border-2 border-[#741317] border-b-4 text-[#FFF4D6] shadow-[0_3px_10px_rgba(201,42,48,0.32),inset_0_1px_0_rgba(255,255,255,0.34)] hover:brightness-110',
  info:
    'bg-gradient-to-b from-[#6CC6FF] to-[#4DB8FF] border-2 border-[#115B8E] border-b-4 text-[#082236] shadow-[0_3px_10px_rgba(77,184,255,0.28),inset_0_1px_0_rgba(255,255,255,0.48)] hover:brightness-105',
  ghost:
    'bg-[#3B2616] hover:bg-[#4A311D] border-2 border-[#6E4B2E] border-b-4 text-[#FFF4D6] shadow-[inset_0_1px_0_rgba(255,244,214,0.14)]',
};

const BUTTON_DISABLED_CLASS =
  'bg-[#4A3525] border-2 border-[#2F2015] border-b-4 text-[#CDB68A] cursor-not-allowed opacity-90 shadow-none';

const BUTTON_BASE_CLASS =
  'inline-flex items-center justify-center gap-1.5 font-display font-extrabold font-num whitespace-nowrap shrink-0 transition-[transform,filter,background-color] duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D]';

export function getChunkyButtonClass(
  variant: ButtonVariant,
  size: ButtonSize = 'md',
  disabled = false,
): string {
  const active = disabled
    ? BUTTON_DISABLED_CLASS
    : `${BUTTON_VARIANT_CLASS[variant]} cursor-pointer active:translate-y-[2px] active:border-b-2`;
  return `${BUTTON_BASE_CLASS} ${BUTTON_SIZE_CLASS[size]} ${active}`;
}

export const BUY_BTN_READY = getChunkyButtonClass('buy', 'md', false);
export const BUY_BTN_DISABLED = getChunkyButtonClass('buy', 'md', true);
export const EQUIP_BTN = getChunkyButtonClass('primary', 'md', false);
export const DANGER_BTN = getChunkyButtonClass('danger', 'md', false);
export const GHOST_BTN = getChunkyButtonClass('ghost', 'md', false);
export const EQUIPPED_BADGE =
  'px-3 py-1.5 rounded-xl bg-[#1D3B26] text-[#3DDC6B] border-2 border-[#3DDC6B]/70 text-[13px] font-display font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`${getChunkyButtonClass(variant, size, disabled)} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export type ChipTone = 'neutral' | 'gold' | 'success' | 'danger' | 'info' | 'mythic';

const CHIP_TONE_CLASS: Record<ChipTone, string> = {
  neutral: 'bg-[#3B2616] text-[#CDB68A] border-[#6E4B2E]',
  gold: 'bg-[#4A3214] text-[#FFC83D] border-[#F5B731]/75',
  success: 'bg-[#1D3B26] text-[#3DDC6B] border-[#3DDC6B]/70',
  danger: 'bg-[#481F1D] text-[#FF8A8E] border-[#FF5A5F]/75',
  info: 'bg-[#1B3548] text-[#4DB8FF] border-[#4DB8FF]/70',
  mythic: 'bg-[#3A2248] text-[#D58CFF] border-[#D58CFF]/70',
};

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
  active?: boolean;
}

export const Chip: React.FC<ChipProps> = ({
  tone = 'neutral',
  active = false,
  className = '',
  children,
  ...rest
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[13px] font-display font-bold font-num whitespace-nowrap shrink-0 ${
        CHIP_TONE_CLASS[tone]
      } ${active ? 'ring-2 ring-[#FFC83D]/80' : ''} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  tone = 'gold',
  size = 'sm',
  className = '',
  children,
  ...rest
}) => {
  const sizeClass =
    size === 'sm' ? 'px-2 py-0.5 text-[12px] rounded-lg' : 'px-2.5 py-1 text-[13px] rounded-xl';
  return (
    <span
      className={`inline-flex items-center justify-center gap-1 border font-display font-extrabold font-num leading-none whitespace-nowrap shrink-0 ${sizeClass} ${CHIP_TONE_CLASS[tone]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: 'gold' | 'success' | 'danger' | 'info';
  height?: 'sm' | 'md' | 'lg';
  showTicks?: boolean;
  label?: React.ReactNode;
  className?: string;
}

const PROGRESS_FILL_CLASS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  gold: 'bg-gradient-to-b from-[#FFD85E] to-[#F5B731]',
  success: 'bg-gradient-to-b from-[#55E880] to-[#3DDC6B]',
  danger: 'bg-gradient-to-b from-[#FF7B7F] to-[#FF5A5F]',
  info: 'bg-gradient-to-b from-[#75CAFF] to-[#4DB8FF]',
};

const PROGRESS_H_CLASS: Record<NonNullable<ProgressBarProps['height']>, string> = {
  sm: 'h-2.5',
  md: 'h-4',
  lg: 'h-6',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  tone = 'gold',
  height = 'md',
  showTicks = false,
  label,
  className = '',
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={`relative w-full overflow-hidden rounded-full bg-[#1C1009] border-2 border-[#6E4B2E] shadow-inner ${PROGRESS_H_CLASS[height]} ${className}`}
    >
      <div
        className={`h-full transition-[width] duration-200 relative ${PROGRESS_FILL_CLASS[tone]}`}
        style={{ width: `${pct}%` }}
      >
        <div className="absolute inset-x-0 top-0 h-1/2 bg-white/25 pointer-events-none" />
      </div>
      {showTicks && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/4 top-0 bottom-0 w-px bg-black/35" />
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-black/35" />
          <div className="absolute left-3/4 top-0 bottom-0 w-px bg-black/35" />
        </div>
      )}
      {label && (
        <div className="absolute inset-0 flex items-center justify-center text-[12px] font-display font-extrabold font-num text-[#FFF4D6]">
          {label}
        </div>
      )}
    </div>
  );
};

export interface StatRowProps {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ReactNode;
  valueTone?: 'default' | 'gold' | 'success' | 'danger' | 'info';
  hint?: string;
  className?: string;
}

const STAT_VALUE_TONE: Record<NonNullable<StatRowProps['valueTone']>, string> = {
  default: 'text-[#FFF4D6]',
  gold: 'text-[#FFC83D]',
  success: 'text-[#3DDC6B]',
  danger: 'text-[#FF5A5F]',
  info: 'text-[#4DB8FF]',
};

export const StatRow: React.FC<StatRowProps> = ({
  label,
  value,
  icon,
  valueTone = 'default',
  hint,
  className = '',
}) => {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#3B2616] border border-[#6E4B2E] ${className}`}
      title={hint}
    >
      <div className="flex items-center gap-2 min-w-0 text-[14px] font-semibold text-[#CDB68A]">
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="leading-snug">{label}</span>
      </div>
      <span
        className={`text-[14px] font-display font-extrabold font-num shrink-0 ${STAT_VALUE_TONE[valueTone]}`}
      >
        {value}
      </span>
    </div>
  );
};

export interface SectionTitleProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  children,
  icon,
  subtitle,
  right,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <div className="min-w-0">
        <h3 className="font-display font-extrabold text-[17px] leading-tight text-[#FFF4D6] flex items-center gap-2">
          {icon && <span className="shrink-0 text-[#FFC83D]">{icon}</span>}
          <span>{children}</span>
        </h3>
        {subtitle && (
          <p className="text-[13px] font-semibold text-[#CDB68A] mt-0.5 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
};
