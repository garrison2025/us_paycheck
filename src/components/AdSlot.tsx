import React, { useEffect, useRef } from 'react';

interface AdSlotProps {
  /** AdSense ad-unit slot ID assigned after approval */
  slotId?: string;
  /** Accessible context label describing placement */
  label?: string;
  /** Reserved min-height class to prevent CLS (CLS = 0) */
  className?: string;
}

/**
 * Optional Google AdSense-ready display container.
 * Renders `null` when `PUBLIC_ADSENSE_CLIENT` / `VITE_ADSENSE_CLIENT` or `slotId` is unconfigured
 * so local/pre-approval builds stay completely clean with zero empty ad boxes or third-party requests.
 * Always place strictly below primary above-the-fold calculator results.
 */
export function AdSlot({
  slotId,
  label = 'Advertisement',
  className = 'min-h-[90px] sm:min-h-[100px]',
}: AdSlotProps): React.ReactElement | null {
  const pushedRef = useRef(false);
  const client =
    typeof import.meta !== 'undefined'
      ? String(
          import.meta.env?.PUBLIC_ADSENSE_CLIENT || import.meta.env?.VITE_ADSENSE_CLIENT || ''
        ).trim()
      : '';

  useEffect(() => {
    if (!client || !slotId || pushedRef.current || typeof window === 'undefined') return;
    pushedRef.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore ad-blocker or script-load errors without breaking calculator UI
    }
  }, [client, slotId]);

  if (!client || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label={label}
      className={`my-6 w-full flex flex-col items-center justify-center rounded-[4px] border border-[#E5E5DF] bg-[#FCFCFA] px-3 py-2 ${className}`}
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7073] mb-1">
        {label}
      </span>
      <ins
        className="adsbygoogle block w-full text-center"
        style={{ display: 'block', minHeight: '90px' }}
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
