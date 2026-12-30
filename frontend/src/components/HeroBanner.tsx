import React from 'react';
import { BrandLogo } from './BrandLogo';
import { FileQuestion, Trophy, Clock, Target, CheckCircle2, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { UserProfile } from '../types';

interface HeroBannerProps {
  profile: UserProfile;
  onNavigate: (tab: string) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ profile, onNavigate }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-cyan-500/30 dark:border-cyan-500/20 bg-gradient-to-br from-[#0A2540] via-[#071D33] to-[#041424] text-white shadow-xl shadow-[#0A2540]/30 transition-all">
      {/* Ambient Cyber Light Gradients */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Decorative Electronic PCB Circuit Traces Left (SVG) */}
      <svg
        className="absolute left-0 top-0 bottom-0 w-40 sm:w-64 h-full pointer-events-none opacity-25 text-cyan-400"
        viewBox="0 0 200 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M-20 40 H80 L120 80 H180" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="180" cy="80" r="4" fill="currentColor" />
        <path d="M-20 120 H50 L90 160 H140 L160 180 H200" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="200" cy="180" r="4" fill="currentColor" />
        <path d="M-20 220 H90 L130 180 H170" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="170" cy="180" r="4" fill="currentColor" />
        <circle cx="50" cy="120" r="3" fill="currentColor" />
        <circle cx="90" cy="160" r="3" fill="currentColor" />
      </svg>

      {/* Decorative Electronic PCB Circuit Traces Right (SVG) */}
      <svg
        className="absolute right-0 top-0 bottom-0 w-40 sm:w-64 h-full pointer-events-none opacity-25 text-emerald-400"
        viewBox="0 0 200 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M220 50 H120 L80 90 H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="90" r="4" fill="currentColor" />
        <path d="M220 140 H150 L110 180 H60 L40 200 H0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="0" cy="200" r="4" fill="currentColor" />
        <path d="M220 240 H110 L70 200 H30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="30" cy="200" r="4" fill="currentColor" />
        <circle cx="150" cy="140" r="3" fill="currentColor" />
      </svg>

      {/* Hero Content Container - Generously spaced and styled for mobile */}
      <div className="relative z-10 p-5 sm:p-7 md:p-9 flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
        {/* Left Column: Official Emblem + Brand Title + Bio */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-6 w-full lg:w-auto">
          {/* Official Emblem Logo (Bigger in mobile view for good looking presentation) */}
          <div className="shrink-0 drop-shadow-2xl">
            <BrandLogo variant="emblem" size="lg" className="hover:scale-105 transition-transform" />
          </div>

          <div className="space-y-2 max-w-xl">
            {/* Target Role & Authority Badges */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs sm:text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/90 text-cyan-300 border border-cyan-500/40 shadow-xs">
                <Target className="w-4 h-4 text-cyan-400" />
                <span>Target: {profile.targetExam || 'Bangladesh Bank Senior Officer (IT)'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 shadow-xs">
                <ShieldCheck className="w-4 h-4 text-[#00A86B]" />
                <span>Bangladesh IT Jobs</span>
              </span>
            </div>

            {/* Official Project Title Wordmark */}
            <div className="pt-0.5">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white flex items-center justify-center sm:justify-start gap-2">
                <span className="text-[#00C0F0] font-black">&lt;</span>
                <span className="text-white font-black">IT</span>
                <span className="text-[#00A86B] font-black">&gt;</span>
                <span className="text-white font-black ml-1">Prep</span>
                <span className="text-[#00A86B] font-black">BD</span>
              </h1>
              <p className="text-sm sm:text-base font-bold text-cyan-100/90 mt-1 flex items-center justify-center sm:justify-start gap-2">
                <span className="h-0.5 w-4 bg-[#00A86B]" />
                <span>IT Job Preparation &amp; Customized Exam App</span>
                <span className="h-0.5 w-4 bg-[#00A86B]" />
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-0.5 max-w-lg">
              Realistic timed CBT simulations for Bangladesh Bank SO/AD (IT), 44th/45th BCS ICT Cadre, BPSC Programmer, and Combined Government Banks.
            </p>
          </div>
        </div>

        {/* Right Column: Prominent Mobile-Friendly Action Buttons (Bigger size for good looking touch targets) */}
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="w-full sm:w-auto min-h-[50px] sm:min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00C0F0] via-[#00B4D8] to-[#00A86B] hover:brightness-110 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-cyan-500/25 transition-all active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <FileQuestion className="w-5 h-5" />
            <span>Create Custom Exam</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </button>

          <div className="grid grid-cols-2 sm:flex gap-2.5 w-full">
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer backdrop-blur-sm"
            >
              <Trophy className="w-4 h-4 text-amber-400 fill-current" />
              <span>Leaderboard</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer backdrop-blur-sm"
            >
              <Clock className="w-4 h-4 text-cyan-300" />
              <span>Exam History</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
