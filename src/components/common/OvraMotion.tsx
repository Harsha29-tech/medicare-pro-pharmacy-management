import React, { useEffect, useRef, useState } from 'react';

interface StripMaskTextProps {
  text: string;
  className?: string;
  delayMs?: number;
  staggerSpanMs?: number;
  growOnIntro?: boolean;
  growDelayMs?: number;
  highlightColor?: string;
}

function seededRandom(seedInput: number): () => number {
  let s = seedInput * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Splits a headline word/phrase into vertical column strips that slide
 * upward out of overflow masks with deterministic seeded stagger
 * (inspired by Ovra pendant-lamp kinetic typography).
 */
export const StripMaskText: React.FC<StripMaskTextProps> = ({
  text,
  className = '',
  delayMs = 180,
  staggerSpanMs = 260,
  growOnIntro = false,
  growDelayMs = 620,
  highlightColor,
}) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const [strips, setStrips] = useState<{ left: number; width: number; r: number }[]>([]);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrefersReduced(reduced);
    if (reduced) return;

    const measure = () => {
      const ghost = ghostRef.current;
      if (!ghost) return;
      const width = ghost.offsetWidth;
      if (width <= 0) return;
      const sw = Math.max(8, Math.min(20, Math.round(width / 12)));
      const count = Math.ceil(width / sw) + 1;
      const rnd = seededRandom(text.length * 7 + (text.charCodeAt(0) || 65));
      const next: { left: number; width: number; r: number }[] = [];
      for (let i = 0; i < count; i++) {
        next.push({ left: i * sw, width: sw + 0.8, r: rnd() });
      }
      setStrips(next);
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }
    return () => ro?.disconnect();
  }, [text]);

  useEffect(() => {
    if (prefersReduced || !growOnIntro || !containerRef.current) return;
    const el = containerRef.current;
    if (typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'scale(0.46)', transformOrigin: 'left bottom' },
        { transform: 'scale(1)', transformOrigin: 'left bottom' },
      ],
      {
        duration: 1050,
        delay: growDelayMs,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'backwards',
      }
    );
    return () => {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    };
  }, [growDelayMs, growOnIntro, prefersReduced]);

  return (
    <span
      ref={containerRef}
      className={`relative inline-block align-bottom select-none ${className}`}
      style={{ color: highlightColor }}
      aria-label={text}
    >
      <span
        ref={ghostRef}
        className={`inline-block whitespace-nowrap ${
          !prefersReduced && strips.length > 0 ? 'opacity-0 pointer-events-none' : ''
        }`}
      >
        {text}
      </span>

      {!prefersReduced &&
        strips.map((strip, idx) => (
          <span
            key={`${idx}-${strip.left}`}
            aria-hidden="true"
            className="absolute top-0 bottom-[-0.14em] overflow-hidden pointer-events-none"
            style={{
              left: `${strip.left}px`,
              width: `${strip.width}px`,
            }}
          >
            <span
              className="absolute top-0 whitespace-nowrap animate-ovra-strip-in"
              style={{
                left: `${-strip.left}px`,
                animationDelay: `${Math.round(delayMs + strip.r * staggerSpanMs)}ms`,
              }}
            >
              {text}
            </span>
          </span>
        ))}
    </span>
  );
};

interface PendantDropProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  showCord?: boolean;
}

/**
 * Drops an architectural card or badge from above on a smooth deceleration
 * curve (cubic-bezier(0.33, 1, 0.68, 1), 850ms), echoing pendant lamps
 * descending on their cords.
 */
export const PendantDrop: React.FC<PendantDropProps> = ({
  children,
  delayMs = 0,
  className = '',
  showCord = false,
}) => {
  return (
    <div
      className={`relative animate-ovra-pendant-drop ${className}`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {showCord && (
        <div
          className="pointer-events-none mx-auto h-5 w-[1.5px] bg-gradient-to-b from-slate-300/40 via-slate-400/60 to-slate-400 dark:from-slate-700/30 dark:to-slate-500/70"
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
};

interface OvraCounterProps {
  value: number;
  durationMs?: number;
  delayMs?: number;
  formatter?: (val: number) => string;
  className?: string;
}

/**
 * Smooth easeOutCubic numeric ticker (1 - (1 - t)^3).
 */
export const OvraCounter: React.FC<OvraCounterProps> = ({
  value,
  durationMs = 800,
  delayMs = 220,
  formatter,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const prevValueRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current === null ? 0 : prevValueRef.current;
    prevValueRef.current = value;
    let rafId = 0;
    const startTime = performance.now() + (from === 0 ? delayMs : 0);

    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startTime) / durationMs));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, delayMs]);

  return <span className={className}>{formatter ? formatter(display) : display}</span>;
};
