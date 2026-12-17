import React, { useEffect, useRef, useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { formatCurrency } from '../../utils/inventoryLogic';

interface MaskedLineHeadlineProps {
  lines: string[];
  className?: string;
  baseDelayMs?: number;
  staggerMs?: number;
  as?: 'h1' | 'h2';
  highlightLineIndex?: number;
}

export const MaskedLineHeadline: React.FC<MaskedLineHeadlineProps> = ({
  lines,
  className = '',
  baseDelayMs = 240,
  staggerMs = 85,
  as = 'h1',
  highlightLineIndex,
}) => {
  const [masking, setMasking] = useState(true);

  useEffect(() => {
    const totalMs = baseDelayMs + Math.max(0, lines.length - 1) * staggerMs + 1020;
    const timer = window.setTimeout(() => setMasking(false), totalMs);
    return () => window.clearTimeout(timer);
  }, [baseDelayMs, lines.length, staggerMs]);

  const Tag = as;

  return (
    <Tag className={className} aria-label={lines.join(' ')}>
      {lines.map((line, idx) => (
        <span key={`${line}-${idx}`} className={masking ? 'mp-line-mask' : 'block'} aria-hidden="true">
          <span
            className="animate-mp-line-reveal"
            style={{
              animationDelay: `${baseDelayMs + idx * staggerMs}ms`,
              color: highlightLineIndex === idx ? 'var(--mp-primary)' : undefined,
            }}
          >
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
};

interface MarqueeTile {
  id: string;
  bgClass: string;
  label: string;
  value: string;
  sublabel: string;
  graphic?: 'shield' | 'pulse' | 'capsule' | 'fefo';
}

interface MarqueeMosaicColumnsProps {
  variant?: 'login' | 'dashboard';
  className?: string;
}

const HANDOFF = 2.1; // seconds
const CRUISE = 3.42; // 50% / 14.6s
const EXTRA = 8; // % overshoot travel before quintOut handoff
const KEYFRAME_STEPS = 36;

function quintOut(x: number): number {
  return 1 - Math.pow(1 - x, 5);
}

export const MarqueeMosaicColumns: React.FC<MarqueeMosaicColumnsProps> = ({
  variant = 'dashboard',
  className = '',
}) => {
  const { kpis, healthScore } = usePharmacy();
  const col1Ref = useRef<HTMLDivElement>(null);
  const col2Ref = useRef<HTMLDivElement>(null);
  const col3Ref = useRef<HTMLDivElement>(null);
  const [introPaused, setIntroPaused] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setIntroPaused(false);
      return;
    }

    const columns: { el: HTMLDivElement | null; up: boolean }[] = [
      { el: col1Ref.current, up: false },
      { el: col2Ref.current, up: true },
      { el: col3Ref.current, up: false },
    ];

    const anims: Animation[] = [];
    let cancelled = false;

    columns.forEach(({ el, up }) => {
      if (!el || typeof el.animate !== 'function') return;
      const sign = up ? -1 : 1;
      const end = up ? 0 : -50;
      const keyframes: Keyframe[] = [];
      for (let i = 0; i <= KEYFRAME_STEPS; i++) {
        const x = i / KEYFRAME_STEPS;
        const left = HANDOFF * (1 - x);
        const y = (end + sign * (CRUISE * left + EXTRA * (1 - quintOut(x)))).toFixed(3);
        keyframes.push({ transform: `translate3d(0, ${y}%, 0)` });
      }
      anims.push(
        el.animate(keyframes, {
          duration: HANDOFF * 1000,
          easing: 'linear',
          fill: 'both',
        })
      );
      anims.push(
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 700,
          delay: 100,
          easing: 'ease-out',
          fill: 'both',
        })
      );
    });

    const failsafe = window.setTimeout(() => {
      if (!cancelled) {
        setIntroPaused(false);
        anims.forEach((a) => {
          try {
            a.cancel();
          } catch {
            // ignore
          }
        });
      }
    }, 4000);

    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        if (cancelled) return;
        window.clearTimeout(failsafe);
        setIntroPaused(false);
        anims.forEach((a) => {
          try {
            a.cancel();
          } catch {
            // ignore
          }
        });
      })
      .catch(() => {
        if (!cancelled) setIntroPaused(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      anims.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // ignore
        }
      });
    };
  }, []);

  const col1Tiles: MarqueeTile[] = [
    {
      id: 'c1-1',
      bgClass: 'bg-[#0F9D91] text-white',
      label: 'FEFO Guard',
      value: '100%',
      sublabel: 'Earliest expiry first',
      graphic: 'fefo',
    },
    {
      id: 'c1-2',
      bgClass: 'bg-[#F9F6F1] text-[#243447] ring-1 ring-[#E6E2D8]',
      label: 'Catalogue',
      value: `${kpis.totalMedicines} SKUs`,
      sublabel: 'Tracked formulations',
      graphic: 'capsule',
    },
    {
      id: 'c1-3',
      bgClass: 'bg-[#0284C7] text-white',
      label: 'Live Units',
      value: kpis.totalInventoryUnits.toLocaleString('en-IN'),
      sublabel: 'Usable inventory',
    },
    {
      id: 'c1-4',
      bgClass: 'bg-[#E85D75] text-white',
      label: 'Expired Lots',
      value: `${kpis.expiredBatchesCount}`,
      sublabel: 'Blocked from issue',
    },
  ];

  const col2Tiles: MarqueeTile[] = [
    {
      id: 'c2-1',
      bgClass: 'bg-[#F2A93B] text-[#1E293B]',
      label: 'Expiring Soon',
      value: `${kpis.expiringMedicinesCount}`,
      sublabel: 'Within warning window',
    },
    {
      id: 'c2-2',
      bgClass: 'bg-[#10243A] text-white ring-1 ring-white/15',
      label: 'Health Score',
      value: `${healthScore.score}/100`,
      sublabel: healthScore.label,
      graphic: 'pulse',
    },
    {
      id: 'c2-3',
      bgClass: 'bg-[#E6F7F3] text-[#087F78] ring-1 ring-[#0F9D91]/20',
      label: 'Active Suppliers',
      value: `${kpis.activeSuppliersCount}`,
      sublabel: 'Verified distributors',
      graphic: 'shield',
    },
    {
      id: 'c2-4',
      bgClass: 'bg-[#6D28D9] text-white',
      label: 'Low Stock',
      value: `${kpis.lowStockMedicinesCount + kpis.outOfStockMedicinesCount}`,
      sublabel: 'Restock queued',
    },
  ];

  const col3Tiles: MarqueeTile[] = [
    {
      id: 'c3-1',
      bgClass: 'bg-[#EAF4FF] text-[#0369A1] ring-1 ring-[#0284C7]/20',
      label: 'Stock Value',
      value: formatCurrency(kpis.totalInventoryValue, '₹'),
      sublabel: 'INR valuation',
    },
    {
      id: 'c3-2',
      bgClass: 'bg-[#16A779] text-white',
      label: 'Safe Shelf-Life',
      value: `${healthScore.shelfLifePct}%`,
      sublabel: '>30 days buffer',
      graphic: 'shield',
    },
    {
      id: 'c3-3',
      bgClass: 'bg-[#F0EDFF] text-[#5B21B6] ring-1 ring-[#6D28D9]/20',
      label: 'Availability',
      value: `${healthScore.stockAvailabilityPct}%`,
      sublabel: 'Healthy SKUs',
      graphic: 'capsule',
    },
    {
      id: 'c3-4',
      bgClass: 'bg-[#151515] text-white ring-1 ring-white/15',
      label: 'Zero-Expired',
      value: `${healthScore.nonExpiredCompliancePct}%`,
      sublabel: 'Batch compliance',
      graphic: 'pulse',
    },
  ];

  const renderGraphic = (graphic?: MarqueeTile['graphic']) => {
    if (!graphic) return null;
    if (graphic === 'shield') {
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6 opacity-80 shrink-0" fill="none" aria-hidden="true">
          <path d="M18 4L30 9.5V17.5C30 24.5 24.8 30.2 18 32.5C11.2 30.2 6 24.5 6 17.5V9.5L18 4Z" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 12V24M12 18H24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    }
    if (graphic === 'pulse') {
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6 opacity-85 shrink-0" fill="none" aria-hidden="true">
          <path d="M4 18H10.5L14 10L19 26L23 15L25.5 18H32" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (graphic === 'capsule') {
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6 opacity-80 shrink-0" fill="none" aria-hidden="true">
          <rect x="10" y="6" width="16" height="24" rx="8" transform="rotate(35 18 18)" stroke="currentColor" strokeWidth="2.2" />
          <path d="M12.5 14L23.5 22" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className="h-6 w-6 opacity-85 shrink-0" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="12" stroke="currentColor" strokeWidth="2.2" />
        <path d="M18 11V18L23 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  };

  const renderTile = (tile: MarqueeTile, dupKey: string) => (
    <div
      key={`${tile.id}-${dupKey}`}
      className={`mp-matte-grain relative overflow-hidden rounded-[20px] ${
        variant === 'login' ? 'p-3.5 min-h-[104px]' : 'p-3 min-h-[92px]'
      } flex flex-col justify-between shadow-sm ${tile.bgClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
          {tile.label}
        </span>
        {renderGraphic(tile.graphic)}
      </div>
      <div className="mt-2">
        <div
          className={`font-mono font-extrabold tracking-tight tabular-nums leading-none ${
            variant === 'login' ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
          }`}
        >
          {tile.value}
        </div>
        <div className="mt-1 text-[10px] font-medium opacity-80 truncate">{tile.sublabel}</div>
      </div>
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden ${introPaused ? 'mp-mosaic-paused' : ''} ${className}`}
      aria-hidden="true"
    >
      <div className="grid grid-cols-3 gap-2.5 h-full">
        {/* Column 1 - Scrolls Down */}
        <div className="relative overflow-hidden h-full">
          <div ref={col1Ref} className="mp-col-down flex flex-col gap-2.5 -mt-6">
            {col1Tiles.map((t) => renderTile(t, 'a'))}
            {col1Tiles.map((t) => renderTile(t, 'b'))}
          </div>
        </div>

        {/* Column 2 - Scrolls Up */}
        <div className="relative overflow-hidden h-full">
          <div ref={col2Ref} className="mp-col-up flex flex-col gap-2.5 -mt-12">
            {col2Tiles.map((t) => renderTile(t, 'a'))}
            {col2Tiles.map((t) => renderTile(t, 'b'))}
          </div>
        </div>

        {/* Column 3 - Scrolls Down */}
        <div className="relative overflow-hidden h-full">
          <div ref={col3Ref} className="mp-col-down flex flex-col gap-2.5 -mt-4">
            {col3Tiles.map((t) => renderTile(t, 'a'))}
            {col3Tiles.map((t) => renderTile(t, 'b'))}
          </div>
        </div>
      </div>

      {/* Soft top/bottom vignette blend */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-white/25 dark:from-[#0B1523]/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-white/25 dark:from-[#0B1523]/35 to-transparent" />
    </div>
  );
};
