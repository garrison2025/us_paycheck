import React from 'react';

export interface SlidingSwitchOption<T extends string | number> {
  value: T;
  label: string;
  shortLabel?: string;
}

interface SlidingSwitchProps<T extends string | number> {
  options: ReadonlyArray<SlidingSwitchOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  controlRole?: 'tablist' | 'group';
  tone?: 'obsidian' | 'chartreuse';
  size?: 'sm' | 'xs';
  className?: string;
}

/**
 * SSR-safe tactile switch with a GPU-accelerated sliding indicator thumb.
 * Uses equal-width CSS grid columns so indicator travel requires zero layout reads.
 */
export function SlidingSwitch<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  controlRole = 'group',
  tone = 'obsidian',
  size = 'sm',
  className = '',
}: SlidingSwitchProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const count = Math.max(1, options.length);
  const isTablist = controlRole === 'tablist';

  const containerClasses =
    tone === 'obsidian'
      ? 'border border-[#0B0D0E] bg-white'
      : 'border border-[#D4D4CC] bg-[#F7F7F3]';

  const thumbClasses =
    tone === 'obsidian'
      ? 'bg-[#0B0D0E]'
      : 'bg-[#C4F82A]';

  const paddingClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : 'px-1.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs';

  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % count;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + count) % count;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = count - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const target = options[nextIdx];
      if (target) {
        onChange(target.value);
        buttonRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div
      role={controlRole}
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      className={`relative grid rounded-[3px] overflow-hidden select-none ${containerClasses} ${className}`}
    >
      {/* Sliding GPU-composited active background */}
      <div
        aria-hidden="true"
        style={{
          width: `${100 / count}%`,
          transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
        }}
        className={`pointer-events-none absolute inset-y-0 left-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${thumbClasses}`}
      />

      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        const textColor =
          tone === 'obsidian'
            ? isActive
              ? 'text-[#C4F82A]'
              : 'text-[#3F4346] hover:text-[#0B0D0E]'
            : isActive
              ? 'text-[#0B0D0E]'
              : 'text-[#4D5154] hover:text-[#0B0D0E]';

        return (
          <button
            key={String(opt.value)}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role={isTablist ? 'tab' : undefined}
            aria-selected={isTablist ? isActive : undefined}
            aria-pressed={!isTablist ? isActive : undefined}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 font-mono font-semibold whitespace-nowrap text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B0D0E] ${paddingClasses} ${textColor}`}
          >
            {opt.shortLabel ? (
              <>
                <span className="sm:hidden">{opt.shortLabel}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </>
            ) : (
              opt.label
            )}
          </button>
        );
      })}
    </div>
  );
}
