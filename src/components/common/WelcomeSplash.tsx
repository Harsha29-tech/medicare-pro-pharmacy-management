import React, { useEffect, useState } from 'react';
import { Activity, HeartPulse, Pill, ShieldCheck } from 'lucide-react';
import { PendantDrop, StripMaskText } from './OvraMotion';

interface WelcomeSplashProps {
  onComplete: () => void;
}

export const WelcomeSplash: React.FC<WelcomeSplashProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(onComplete, 450);
      return () => window.clearTimeout(quickTimer);
    }

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2350);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 2750);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#E6F7F3] via-white to-[#EAF4FF] dark:from-[#0B1523] dark:via-[#0D262B] dark:to-[#10243A] transition-all duration-400 ease-out select-none ${
        exiting ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100 animate-mp-fade-in'
      }`}
      role="status"
      aria-label="Loading MEDICARE PRO"
    >
      {/* Soft glowing radial gradient backdrop */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl opacity-45 dark:opacity-30 animate-mp-pulse-soft"
        style={{
          background:
            'radial-gradient(circle, var(--mp-primary) 0%, rgba(20, 184, 166, 0.16) 55%, transparent 75%)',
        }}
      />

      {/* Subtle floating decorative medical elements */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-[14%] top-[22%] text-[#0F9D91]/25 dark:text-[#14B8A6]/20 animate-mp-float-gentle"
          style={{ animationDelay: '0ms' }}
        >
          <Pill className="h-9 w-9 -rotate-12" />
        </div>
        <div
          className="absolute right-[16%] top-[26%] text-[#0284C7]/20 dark:text-sky-400/20 animate-mp-float-gentle"
          style={{ animationDelay: '900ms' }}
        >
          <HeartPulse className="h-10 w-10 rotate-6" />
        </div>
        <div
          className="absolute left-[20%] bottom-[22%] text-[#16A779]/20 dark:text-emerald-400/20 animate-mp-float-gentle"
          style={{ animationDelay: '1600ms' }}
        >
          <ShieldCheck className="h-9 w-9 -rotate-6" />
        </div>
        <div
          className="absolute right-[18%] bottom-[24%] text-[#0F9D91]/20 dark:text-[#14B8A6]/20 animate-mp-float-gentle"
          style={{ animationDelay: '500ms' }}
        >
          <Activity className="h-8 w-8 rotate-12" />
        </div>
      </div>

      {/* Central Animated Logo + Brand Name + Tagline */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* Animated Logo Container with Pendant Drop */}
        <PendantDrop delayMs={100} className="mb-6">
          <div className="relative flex items-center justify-center">
            <div
              className="absolute -inset-3 rounded-3xl opacity-30 blur-xl animate-mp-pulse-soft"
              style={{
                background: 'linear-gradient(135deg, var(--mp-primary), var(--mp-deep))',
              }}
            />
            <div
              className="relative flex h-20 w-20 items-center justify-center rounded-2xl shadow-xl animate-mp-logo-reveal"
              style={{
                background: 'linear-gradient(135deg, var(--mp-primary), var(--mp-deep))',
              }}
            >
              <svg
                width="48"
                height="48"
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="text-white"
              >
                {/* Hexagonal Shield with stroke-draw animation */}
                <path
                  d="M6 11L18 4.5L30 11V25L18 31.5L6 25V11Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  className="animate-mp-draw-stroke"
                />
                {/* Medical Cross */}
                <path
                  d="M18 11.5V24.5M11.5 18H24.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.28"
                />
                {/* ECG Healthcare Pulse Line */}
                <path
                  d="M8.5 18.5H13L15.2 13.5L18.2 23.5L20.8 16L22.5 18.5H27.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-mp-pulse-line"
                  style={{ animationDelay: '220ms' }}
                />
              </svg>
            </div>
          </div>
        </PendantDrop>

        {/* Vertical Strip-Sliced Brand Reveal with Baseline Grow */}
        <h1 className="flex flex-col items-center text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.02] text-[#243447] dark:text-white">
          <StripMaskText text="MEDICARE" delayMs={180} growOnIntro growDelayMs={720} />
          <StripMaskText
            text="PRO"
            delayMs={320}
            growOnIntro
            growDelayMs={720}
            highlightColor="var(--mp-primary)"
          />
        </h1>

        {/* Tagline */}
        <p
          className="mt-3 text-sm sm:text-base font-medium text-[#64748B] dark:text-slate-300 animate-ovra-ui-rise"
          style={{ animationDelay: '960ms' }}
        >
          Smarter Inventory. Safer Medicines.
        </p>

        {/* Animated Loading Progress Indicator */}
        <div
          className="mt-8 w-56 sm:w-64 animate-ovra-ui-rise"
          style={{ animationDelay: '1080ms' }}
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div
              className="h-full w-full rounded-full animate-mp-progress-fill"
              style={{
                animationDelay: '450ms',
                background: 'linear-gradient(90deg, var(--mp-primary), var(--mp-deep))',
              }}
            />
          </div>
          <p className="mt-2.5 text-[11px] font-semibold tracking-wide text-[#8190A5] dark:text-slate-400">
            Preparing Smart Pharmacy Workspace...
          </p>
        </div>
      </div>

      {/* Subtle Skip Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-6 right-6 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#8190A5] hover:bg-white/70 dark:hover:bg-slate-800/70 hover:text-[#243447] dark:hover:text-white transition-colors animate-mp-fade-in"
        style={{ animationDelay: '650ms' }}
      >
        Skip intro
      </button>
    </div>
  );
};
