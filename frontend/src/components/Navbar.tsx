import React, { useState, useRef, useEffect } from 'react';
import {
  Sun,
  Moon,
  User,
  LogIn,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Award,
  Sparkles,
  Flame,
  Volume2,
  VolumeX,
  Crown,
  Trophy
} from 'lucide-react';
import { UserProfile, UserStats } from '../types';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { isSoundEnabled, setSoundEnabled, playNotificationSound } from '../utils/soundEffects';

interface NavbarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  profile?: UserProfile;
  stats?: UserStats;
  onOpenPricing?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onNavigate,
  theme,
  onToggleTheme,
  stats,
  onOpenPricing
}) => {
  const { session, status, openAuthModal, signOut } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isAuthenticated = status === 'authenticated' && !!session?.user;
  const currentUser = session?.user;
  const isAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.email === 'admin@gmail.com' ||
    currentUser?.email === 'junayedahmednipun@gmail.com';

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Practice and Question Bank temporarily hidden per user request. Toggle to false when user asks to undo.
  const HIDE_PRACTICE_AND_QUESTION_BANK = true;

  const rawLinks = isAuthenticated
    ? [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'create', label: 'Custom Exam' },
        { id: 'practice', label: 'Practice' },
        { id: 'question-bank', label: 'Question Bank (DB)' },
        { id: 'leaderboard', label: 'Leaderboard' },
        ...(isAdmin ? [{ id: 'admin', label: 'Admin Dashboard' }] : [])
      ]
    : [
        { id: 'home', label: 'Home' },
        { id: 'create', label: 'Custom Exam' },
        { id: 'practice', label: 'Practice' },
        { id: 'question-bank', label: 'Question Bank (DB)' },
        { id: 'leaderboard', label: 'Leaderboard' },
        { id: 'admin', label: 'Admin' }
      ];

  const navLinks = HIDE_PRACTICE_AND_QUESTION_BANK
    ? rawLinks.filter((l) => l.id !== 'practice' && l.id !== 'question-bank')
    : rawLinks;

  return (
    <div className="w-full max-w-full border-b border-cyan-100 dark:border-slate-800/80 bg-white/95 dark:bg-[#071626]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-2 sm:px-3 md:px-4 lg:px-6 xl:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1 md:gap-1.5 lg:gap-2">
          {/* Zone 1: Official Brand Logo & Wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'home')}
              className="group flex items-center gap-1.5 sm:gap-2.5 text-left focus:outline-none cursor-pointer"
              aria-label="Go to Home"
            >
              {/* Circular Emblem Icon */}
              <BrandLogo variant="emblem" size="sm" className="group-hover:scale-105 transition-transform shrink-0" />

              <div>
                <div className="flex items-baseline font-black tracking-tight text-sm sm:text-base lg:text-lg xl:text-xl">
                  <span className="text-[#00C0F0] font-black">&lt;</span>
                  <span className="text-[#0A2540] dark:text-white font-black px-0.5">IT</span>
                  <span className="text-[#00A86B] font-black">&gt;</span>
                  <span className="text-[#0A2540] dark:text-white font-extrabold ml-0.5 sm:ml-1">Prep</span>
                  <span className="text-[#00A86B] font-extrabold">BD</span>
                </div>
                <span className="hidden xl:inline-block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  IT Job Preparation &amp; Exam App
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Desktop Navigation Links (Responsive compact on tablet/mid-screens) */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 xl:gap-1.5 shrink min-w-0">
            {navLinks.map((link) => {
              const isActive =
                currentTab === link.id ||
                (link.id === 'create' && (currentTab === 'scheduled' || currentTab === 'create'));
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    if (link.id === 'pricing' && onOpenPricing) {
                      onOpenPricing();
                    } else {
                      onNavigate(link.id);
                    }
                  }}
                  className={`min-h-[34px] sm:min-h-[36px] px-1.5 md:px-2 lg:px-2.5 xl:px-3.5 py-1 sm:py-1.5 text-xs lg:text-sm font-bold rounded-xl whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/15 to-emerald-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/30'
                      : link.id === 'pricing'
                      ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {link.id === 'pricing' && <Crown className="w-3.5 h-3.5 inline mr-1 text-amber-500" />}
                  <span>{link.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions (Theme toggle + NextAuth Account / Sign In) */}
          <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 shrink-0">
            {/* Quick Offers Modal Trigger Button */}
            {onOpenPricing && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="min-h-[34px] sm:min-h-[36px] flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 xl:px-3 py-1 sm:py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all active:scale-95 cursor-pointer shadow-xs shrink-0"
                title="Special Offers & Subscription Plans"
                aria-label="Special Offers & Subscription Plans"
              >
                <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                <span className="hidden lg:inline font-sans">Offers</span>
              </button>
            )}

            {/* Daily Streak Counter Badge */}
            {stats !== undefined && (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className={`min-h-[34px] sm:min-h-[36px] flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 xl:px-2.5 py-1 sm:py-1.5 rounded-xl border text-xs font-bold font-mono transition-all active:scale-95 cursor-pointer shrink-0 ${
                  stats.streakDays > 0
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700/70 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400'
                }`}
                title={
                  stats.streakDays > 0
                    ? `${stats.streakDays}-day streak! ${stats.isStreakActiveToday ? 'Active today 🔥' : 'Complete an exam to maintain!'}`
                    : 'Start your daily exam streak!'
                }
              >
                <Flame
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                    stats.streakDays > 0
                      ? 'text-amber-500 fill-amber-500 animate-pulse'
                      : 'text-slate-400'
                  }`}
                />
                <span>{stats.streakDays}</span>
                <span className="hidden xl:inline text-[10px] font-sans font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  {stats.streakDays === 1 ? 'Day' : 'Days'}
                </span>
              </button>
            )}

            {/* Sound Effects Toggle Button (Icon only) */}
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) {
                  playNotificationSound();
                }
              }}
              className={`min-h-[34px] min-w-[34px] sm:min-h-[36px] sm:min-w-[36px] p-1.5 sm:p-2 rounded-xl transition-all border flex items-center justify-center cursor-pointer active:scale-95 shrink-0 ${
                soundOn
                  ? 'bg-cyan-50/80 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 shadow-xs hover:bg-cyan-100/70 dark:hover:bg-cyan-900/50'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              aria-label="Toggle notification sounds"
              title={soundOn ? 'Sound: ON (Click to mute)' : 'Sound: Muted (Click to enable)'}
            >
              {soundOn ? (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-600 dark:text-cyan-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
              )}
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[34px] min-w-[34px] sm:min-h-[36px] sm:min-w-[36px] p-1.5 sm:p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Toggle color mode"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0A2540]" />}
            </button>

            {/* NextAuth Authentication Component */}
            {isAuthenticated && currentUser ? (
              <div className="relative shrink-0" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className={`min-h-[34px] sm:min-h-[36px] flex items-center gap-1 sm:gap-1.5 xl:gap-2 px-1 sm:px-1.5 xl:px-2.5 py-1 rounded-xl transition-all active:scale-95 cursor-pointer border ${
                    currentTab === 'profile' || isUserMenuOpen
                      ? 'bg-cyan-50 dark:bg-cyan-950/80 text-cyan-900 dark:text-cyan-200 border-cyan-400'
                      : 'border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                  aria-label="User Account Menu"
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-[#00C0F0] to-[#00A86B] text-white flex items-center justify-center font-black text-xs sm:text-sm shadow-xs shrink-0 overflow-hidden">
                    {currentUser.image ? (
                      <img src={currentUser.image} alt={currentUser.name} className="w-full h-full object-cover" />
                    ) : (
                      currentUser.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="hidden xl:flex flex-col text-left leading-tight max-w-[120px] truncate">
                    <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      {currentUser.role === 'admin' ? 'Admin' : 'Candidate'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden xl:block" />
                </button>

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onNavigate('profile');
                      }}
                      className="w-full text-left px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                      title="View My Profile"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {currentUser.email}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold border border-emerald-200 dark:border-emerald-800">
                          <ShieldCheck className="w-3 h-3" />
                          {currentUser.role === 'admin' ? 'Administrator' : 'Verified Candidate'}
                        </span>
                      </div>
                    </button>

                    <div className="py-1">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onNavigate('admin');
                          }}
                          className="w-full px-4 py-2 text-xs text-left font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-amber-500" />
                          Admin Dashboard
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigate('profile');
                        }}
                        className="w-full px-4 py-2 text-xs text-left font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        <User className="w-4 h-4 text-cyan-600" />
                        My Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigate('history');
                        }}
                        className="w-full px-4 py-2 text-xs text-left font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        <Award className="w-4 h-4 text-emerald-600" />
                        Exam History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigate('leaderboard-custom');
                        }}
                        className="w-full px-4 py-2 text-xs text-left font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center gap-2 cursor-pointer"
                      >
                        <Trophy className="w-4 h-4 text-amber-500" />
                        Custom Exam Leaderboards
                      </button>
                    </div>

                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          signOut();
                        }}
                        className="w-full px-4 py-2 text-xs text-left font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3.5 xl:px-4 py-1 sm:py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:opacity-95 text-white shadow-sm shadow-cyan-500/20 active:scale-95 transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-white shrink-0" />
                <span className="whitespace-nowrap">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
