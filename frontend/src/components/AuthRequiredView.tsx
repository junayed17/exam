import React from 'react';
import { Lock, LogIn, UserPlus, Sparkles, BookOpen, Database, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AuthRequiredViewProps {
  targetTabName?: string;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onNavigatePublic: (tab: string) => void;
}

export const AuthRequiredView: React.FC<AuthRequiredViewProps> = ({
  targetTabName = 'Custom Exam',
  onOpenLogin,
  onOpenSignup,
  onNavigatePublic
}) => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-16">
      <div className="relative overflow-hidden bg-white dark:bg-[#071626] rounded-3xl border border-cyan-200 dark:border-cyan-900/60 p-6 sm:p-10 text-center shadow-xl shadow-cyan-500/5">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-1/4 w-64 h-64 bg-cyan-500/10 dark:bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Lock Icon / Brand Emblem */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-cyan-500/15 via-emerald-500/15 to-blue-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shadow-inner">
                <Lock className="w-10 h-10 sm:w-12 sm:h-12" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white flex items-center justify-center shadow-md">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Heading & Notice */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <Sparkles className="w-3.5 h-3.5" />
              Private Route · Authentication Required
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Sign In to Access {targetTabName}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
              Custom mock exams, your detailed answer sheets, and live leaderboard rankings are securely saved to your account. Sign in to continue to <strong className="text-cyan-600 dark:text-cyan-400">{targetTabName}</strong>.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-105 active:scale-95 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
            >
              <LogIn className="w-4.5 h-4.5" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={onOpenSignup}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <UserPlus className="w-4.5 h-4.5" />
              <span>Create Free Account</span>
            </button>
          </div>

          {/* Quick public options */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Or explore available features:</span>
            <button
              type="button"
              onClick={() => onNavigatePublic('practice')}
              className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              MCQ Practice Bank
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              type="button"
              onClick={() => onNavigatePublic('question-bank')}
              className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Database Question Bank
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
