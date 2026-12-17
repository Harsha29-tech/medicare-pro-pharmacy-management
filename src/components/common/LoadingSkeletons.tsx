import React, { useEffect, useRef, useState } from 'react';

interface BrandedLoaderProps {
  label?: string;
}

export const BrandedLoader: React.FC<BrandedLoaderProps> = ({
  label = 'Loading pharmacy data...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center animate-mp-fade-in">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm animate-mp-pulse-soft"
        style={{
          background: 'linear-gradient(135deg, var(--mp-primary), var(--mp-deep))',
        }}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M4 12H8L10.5 6.5L13.5 17.5L16 10.5L17.5 12H20"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-mp-pulse-line"
          />
        </svg>
      </div>
      <p className="mt-3 text-xs font-semibold text-[#8190A5] dark:text-slate-400">{label}</p>
    </div>
  );
};

export const KpiSkeletonGrid: React.FC<{ count?: number }> = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-mp-fade-in">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5 flex-1">
              <div className="h-3 w-24 rounded-md mp-skeleton" />
              <div className="h-7 w-20 rounded-lg mp-skeleton" />
            </div>
            <div className="h-10 w-10 rounded-xl mp-skeleton shrink-0" />
          </div>
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-2.5">
            <div className="h-2.5 w-28 rounded mp-skeleton" />
            <div className="h-2.5 w-16 rounded mp-skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const ChartSkeletonCard: React.FC<{ heightClass?: string }> = ({
  heightClass = 'h-68',
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 animate-mp-fade-in">
      <div className="space-y-2 mb-4">
        <div className="h-4 w-44 rounded-md mp-skeleton" />
        <div className="h-3 w-56 rounded-md mp-skeleton" />
      </div>
      <div className={`${heightClass} w-full flex items-end gap-3 pt-4`}>
        {[45, 72, 58, 86, 64, 92].map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-lg mp-skeleton"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
};

export const TableSkeletonRows: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 5,
}) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-slate-100 dark:border-slate-800/70">
          {Array.from({ length: columns }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-3.5">
              <div
                className="h-3.5 rounded-md mp-skeleton"
                style={{ width: cIdx === 0 ? '78%' : '62%' }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
};

interface ScrollRevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const ScrollRevealSection: React.FC<ScrollRevealSectionProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );

    observer.observe(el);

    // Safety fallback so content is never hidden on short viewports
    const safety = window.setTimeout(() => setVisible(true), 600);

    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      } ${className}`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
};
