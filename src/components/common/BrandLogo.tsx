import React from 'react';

interface BrandLogoProps {
  collapsed?: boolean;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false, inverted = true }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm"
        style={{
          background: 'linear-gradient(135deg, var(--mp-primary), var(--mp-deep))',
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <path
            d="M12 8.25V15.75M8.25 12H15.75"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div
            className={`text-sm font-extrabold tracking-tight whitespace-nowrap ${
              inverted ? 'text-white' : 'text-[#243447] dark:text-white'
            }`}
          >
            MEDICARE <span style={{ color: 'var(--mp-primary)' }}>PRO</span>
          </div>
          <div
            className={`text-[11px] font-medium whitespace-nowrap ${
              inverted ? 'text-slate-300' : 'text-[#8190A5] dark:text-slate-400'
            }`}
          >
            Smarter Inventory
          </div>
        </div>
      )}
    </div>
  );
};
