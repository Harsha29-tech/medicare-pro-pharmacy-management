import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { MarqueeMosaicColumns } from '../components/common/MarqueeMosaicColumns';
import { PendantDrop, StripMaskText } from '../components/common/OvraMotion';
import { usePharmacy } from '../context/PharmacyContext';
import { UserRole } from '../types/pharmacy';

export const LoginPage: React.FC = () => {
  const { login, demoSignIn } = usePharmacy();
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [email, setEmail] = useState('ananya.rao@medicarepro.in');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSelect = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    if (nextRole === 'ADMIN') {
      setEmail('ananya.rao@medicarepro.in');
    } else {
      setEmail('rohan.k@medicarepro.in');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    window.setTimeout(() => {
      const res = login({ email, password, role, rememberMe });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Please check your credentials.');
      }
    }, 260);
  };

  const handleDemoAccess = (demoRole: UserRole) => {
    if (submitting) return;
    setSubmitting(true);
    window.setTimeout(() => {
      demoSignIn(demoRole);
    }, 220);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] dark:bg-[#0B1523] p-4 sm:p-6 animate-mp-fade-in">
      <div className="w-full max-w-5xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-mp-fade-up">
        {/* Left Branding & Illustration Panel */}
        <div
          className="lg:col-span-6 relative bg-gradient-to-br from-[#E6F7F3] via-[#EAF4FF] to-[#F0EDFF] dark:from-[#0D262B] dark:via-[#10243A] dark:to-[#1D1836] p-8 sm:p-10 flex flex-col justify-between overflow-hidden animate-mp-fade-up"
          style={{ animationDelay: '70ms' }}
        >
          {/* Decorative soft shapes */}
          <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#0F9D91]/10 blur-xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 h-64 w-64 rounded-full bg-[#0284C7]/10 blur-xl" />

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div className="animate-mp-nav-down" style={{ animationDelay: '160ms' }}>
                <BrandLogo inverted={false} />
              </div>

              {/* Ovra-inspired cord-dropped status pendants */}
              <div className="hidden sm:flex items-start gap-2.5 -mt-8 sm:-mt-10">
                <PendantDrop delayMs={320} showCord>
                  <div className="rounded-xl border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-[#0B1523]/80 px-2.5 py-1.5 text-[10px] font-bold text-[#087F78] dark:text-[#14B8A6] shadow-sm backdrop-blur-xs">
                    FEFO Live
                  </div>
                </PendantDrop>
                <PendantDrop delayMs={520} showCord>
                  <div className="rounded-xl border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-[#0B1523]/80 px-2.5 py-1.5 text-[10px] font-bold text-[#0284C7] shadow-sm backdrop-blur-xs">
                    INR (₹)
                  </div>
                </PendantDrop>
                <PendantDrop delayMs={720} showCord>
                  <div className="rounded-xl border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-[#0B1523]/80 px-2.5 py-1.5 text-[10px] font-bold text-[#6D28D9] dark:text-violet-300 shadow-sm backdrop-blur-xs">
                    Expiry AI
                  </div>
                </PendantDrop>
              </div>
            </div>

            <h1 className="mt-7 flex flex-col items-start text-3xl sm:text-4xl font-extrabold text-[#243447] dark:text-white tracking-tight leading-[1.06]">
              <StripMaskText text="Smarter Inventory." delayMs={200} />
              <StripMaskText
                text="Safer Medicines."
                delayMs={380}
                highlightColor="var(--mp-primary)"
              />
            </h1>
            <p
              className="mt-3 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed max-w-md animate-ovra-ui-rise"
              style={{ animationDelay: '700ms' }}
            >
              A modern pharmacy intelligence platform built for real-time batch expiry monitoring,
              FEFO dispatch enforcement, supplier orchestration, and INR inventory valuation.
            </p>
          </div>

          {/* 3-Column Opposing Marquee Mosaic */}
          <div className="relative z-10 my-6">
            <MarqueeMosaicColumns
              variant="login"
              className="h-[246px] rounded-2xl border border-white/70 dark:border-slate-700/70 bg-white/45 dark:bg-[#0B1523]/45 p-2.5 backdrop-blur-xs shadow-sm"
            />
          </div>

          <div
            className="relative z-10 flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-slate-300 animate-mp-quart-up"
            style={{ animationDelay: '780ms' }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#087F78] dark:text-[#14B8A6]">
              <ShieldCheck className="h-4 w-4" />
              FEFO Batch Guardrails
            </span>
            <span>·</span>
            <span>INR (₹) Valuation</span>
            <span>·</span>
            <span>Spring Boot REST Ready</span>
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div
          className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center animate-mp-fade-up"
          style={{ animationDelay: '140ms' }}
        >
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-2xl font-extrabold text-[#243447] dark:text-white">
              Welcome back
            </h2>
            <p className="mt-1 text-xs text-[#8190A5]">
              Sign in with your pharmacy role to access the command centre
            </p>

            {/* Role Toggle */}
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#F7F9FC] dark:bg-[#0B1523] p-1.5 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleRoleSelect('ADMIN')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  role === 'ADMIN'
                    ? 'bg-white dark:bg-[#10243A] text-[#087F78] dark:text-white shadow-sm'
                    : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrator
              </button>
              <button
                type="button"
                onClick={() => handleRoleSelect('STAFF')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  role === 'STAFF'
                    ? 'bg-white dark:bg-[#10243A] text-[#087F78] dark:text-white shadow-sm'
                    : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Pharmacy Staff
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-[#E85D75]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                  Pharmacy Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@medicarepro.in"
                    required
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-10 pr-3.5 py-2.5 text-sm text-[#243447] dark:text-white focus:border-[#0F9D91] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    required
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-10 pr-10 py-2.5 text-sm text-[#243447] dark:text-white focus:border-[#0F9D91] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8190A5] hover:text-[#243447] dark:hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer select-none text-[#243447] dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F9D91] focus:ring-[#0F9D91]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((v) => !v)}
                  className="font-semibold text-[#0F9D91] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {forgotNotice && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#E6F7F3]/60 dark:bg-[#0B1523] p-3 text-[11px] text-[#243447] dark:text-slate-300">
                  In this prototype, no plain-text passwords are stored. Enter any password (6+ chars) or use the Demo Access buttons below.
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F9D91] hover:bg-[#087F78] disabled:opacity-75 py-3 text-sm font-bold text-white shadow-sm hover:shadow-md transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In to Workspace
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Instant Demo Evaluator Access */}
            <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5">
              <p className="text-[11px] font-semibold text-[#8190A5] mb-2.5 text-center">
                Instant Demo Workspace Access (Sample Pharmacy Dataset)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoAccess('ADMIN')}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#E6F7F3]/60 dark:bg-[#0B1523] px-3 py-2 text-xs font-semibold text-[#087F78] dark:text-[#14B8A6] hover:border-[#0F9D91] hover:-translate-y-0.5 transition-all disabled:opacity-70"
                >
                  Enter as Admin
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoAccess('STAFF')}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EAF4FF]/60 dark:bg-[#0B1523] px-3 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[#0284C7] hover:-translate-y-0.5 transition-all disabled:opacity-70"
                >
                  Enter as Staff
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
