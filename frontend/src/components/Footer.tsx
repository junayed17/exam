import React from 'react';
import { BrandLogo } from './BrandLogo';
import { ShieldCheck, Heart, Sparkles, BookOpen, Trophy, ExternalLink } from 'lucide-react';

interface FooterProps {
  onNavigate: (tab: string) => void;
  onOpenLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenLogin }) => {
  return (
    <footer className="w-full border-t border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-[#05111d] backdrop-blur-md text-slate-600 dark:text-slate-400 py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Col 1: Brand Info */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <BrandLogo variant="emblem" size="sm" />
              <div className="flex items-baseline font-black tracking-tight text-lg text-slate-900 dark:text-white">
                <span className="text-[#00C0F0]">&lt;</span>
                <span className="px-0.5">IT</span>
                <span className="text-[#00A86B]">&gt;</span>
                <span className="ml-1">Prep</span>
                <span className="text-[#00A86B]">BD</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
              The dedicated competitive IT recruitment mock test platform for Bangladesh Bank, Combined Banks, BPSC, and government IT officer examinations.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              <span>100% Free &amp; Open For All IT Job Aspirants</span>
            </div>
          </div>

          {/* Col 2: Quick Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform Features
            </h4>
            <ul className="space-y-2 text-xs font-medium">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  Platform Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  Custom Mock Builder
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  Scheduled Live Competitions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  Nationwide Leaderboards
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Target Exams Covered */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Target Recruitment Exams
            </h4>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Bangladesh Bank AD (ICT)
              </span>
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Bangladesh Bank SO (IT)
              </span>
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Combined 8 Banks IT
              </span>
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                BPSC Assistant Programmer
              </span>
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Ministry IT Officer
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-6 border-t border-slate-200/60 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 dark:text-slate-500">
          <p>© {new Date().getFullYear()} IT Prep BD. All rights reserved.</p>
          <p className="flex items-center gap-1">
            <span>Built with focus for Bangladesh IT Professionals</span>
            <Sparkles className="w-3.5 h-3.5 text-[#00A86B]" />
          </p>
        </div>
      </div>
    </footer>
  );
};
