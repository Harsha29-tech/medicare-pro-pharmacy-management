import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  GitCompareArrows,
  HelpCircle,
  Palette,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';

export const HelpGuideModal: React.FC = () => {
  const { helpGuideOpen, setHelpGuideOpen, navigate } = usePharmacy();
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (helpGuideOpen) setClosing(false);
  }, [helpGuideOpen]);

  if (!helpGuideOpen && !closing) return null;

  const closeWithMotion = (after?: () => void) => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      setHelpGuideOpen(false);
      after?.();
    }, 170);
  };

  const steps = [
    {
      icon: Search,
      title: '1. Global Command Centre (Ctrl+K)',
      desc: 'Jump instantaneously to any medicine, batch number, supplier, or module from the top search bar.',
      action: () => closeWithMotion(),
    },
    {
      icon: CalendarClock,
      title: '2. Expiry Intelligence & Isolation',
      desc: 'Click any date on the monthly expiry calendar to inspect expiring lots and quarantine expired stock safely.',
      action: () => closeWithMotion(() => navigate('expiry-intelligence')),
    },
    {
      icon: GitCompareArrows,
      title: '3. FEFO Stock Outward Enforcement',
      desc: 'First-Expiry-First-Out automatically prioritizes the earliest eligible batch and blocks expired or negative-stock issues.',
      action: () => closeWithMotion(() => navigate('stock-outward')),
    },
    {
      icon: Palette,
      title: '4. Three Healthcare Pastel Themes',
      desc: 'Switch between Fresh Mint, Ocean Breeze, and Lavender Cloud (plus Light/Dark modes) in Settings or the top bar.',
      action: () => closeWithMotion(() => navigate('settings')),
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 ${
        closing ? 'animate-mp-backdrop-out' : 'animate-mp-backdrop-in'
      }`}
      onClick={() => closeWithMotion()}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-6 shadow-2xl ${
          closing ? 'animate-mp-modal-out' : 'animate-mp-modal-in'
        }`}
      >
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--mp-soft)] text-[var(--mp-primary)]">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#243447] dark:text-white">
                MEDICARE PRO Quick Walkthrough &amp; Help
              </h2>
              <p className="text-xs text-[#8190A5]">
                Prototype guidance, keyboard shortcuts, and inventory safety rules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => closeWithMotion()}
            className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close help guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                type="button"
                onClick={s.action}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] p-4 hover:border-[var(--mp-primary)] hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-[var(--mp-primary)]" />
                  <ArrowRight className="h-3.5 w-3.5 text-[#8190A5]" />
                </div>
                <h3 className="mt-2 text-xs font-bold text-[#243447] dark:text-white">{s.title}</h3>
                <p className="mt-1 text-[11px] text-[#8190A5] leading-relaxed">{s.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--mp-soft)]/50 dark:bg-[#0B1523] p-3.5 flex items-start gap-2.5 text-xs text-[#243447] dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-[var(--mp-primary)] shrink-0 mt-0.5" />
          <span>
            <strong>Data Transparency:</strong> This frontend prototype runs on sample INR (₹) pharmacy data persisted in your browser, with REST API endpoints ready for Java 21 + Spring Boot + MySQL integration.
          </span>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => closeWithMotion()}
            className="rounded-xl bg-[var(--mp-primary)] hover:bg-[var(--mp-deep)] px-5 py-2 text-xs font-semibold text-white transition-colors"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
