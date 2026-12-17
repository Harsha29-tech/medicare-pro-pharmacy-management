import React from 'react';

interface SmartEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const SmartEmptyState: React.FC<SmartEmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] py-12 px-6 text-center flex flex-col items-center">
      <svg
        width="96"
        height="72"
        viewBox="0 0 96 72"
        fill="none"
        aria-hidden="true"
        className="mb-3"
      >
        <rect x="12" y="10" width="72" height="52" rx="14" fill="var(--mp-soft)" />
        <path
          d="M36 36H60M48 24V48"
          stroke="var(--mp-primary)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <h3 className="text-sm font-bold text-[#243447] dark:text-white">{title}</h3>
      <p className="mt-1 text-xs text-[#8190A5] max-w-sm">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors"
          style={{ backgroundColor: 'var(--mp-primary)' }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
