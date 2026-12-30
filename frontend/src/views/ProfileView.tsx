import React, { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import Swal from 'sweetalert2';
import { UserProfile, UserStats } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Edit2,
  Check,
  Award,
  Zap,
  Target,
  LogIn,
  LogOut,
  ShieldCheck,
  Mail,
  Sparkles,
  Lock,
  Flame,
  Crown,
  Trophy
} from 'lucide-react';
import { fetchUserStreak } from '../utils/api';

interface ProfileViewProps {
  profile: UserProfile;
  stats: UserStats;
  onUpdateProfile: (updated: UserProfile) => void;
  onResetAllData: () => void;
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
}

interface ProfileFormData {
  name: string;
  targetExam: string;
  institution: string;
}

const TARGET_EXAM_OPTIONS = [
  'Bangladesh Bank Senior Officer (IT)',
  'Bangladesh Bank Assistant Director (General/IT)',
  'BCS (Information & Communication Technology Cadre)',
  'BPSC Assistant Network Engineer / Programmer',
  'Sonali / Janata / Agrani Bank IT Officer',
  'Software Engineer / Full Stack Developer (Tech Sector)',
  'Lecturer in CSE (Public / Private Universities)'
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  stats,
  onUpdateProfile,
  onResetAllData,
  showToast
}) => {
  const { session, status, openAuthModal, signOut } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!session?.user;
  const currentUser = session?.user;

  // Real candidate display name directly from session/database
  const candidateDisplayName =
    currentUser?.name ||
    (profile.name && profile.name !== 'Tanvir Hossain' && profile.name !== 'Tanvir Hasan' ? profile.name : '') ||
    currentUser?.email?.split('@')[0] ||
    'Registered Candidate';

  const [isEditing, setIsEditing] = useState(false);

  // Live streak state fetched dynamically from MongoDB Atlas
  const [liveStreak, setLiveStreak] = useState<{
    currentStreak: number;
    maxStreak: number;
    isStreakMaster: boolean;
    lastActiveDate: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (currentUser?.email) {
      fetchUserStreak(currentUser.email).then((res) => {
        if (active && res.success) {
          setLiveStreak({
            currentStreak: res.currentStreak,
            maxStreak: res.maxStreak,
            isStreakMaster: res.isStreakMaster,
            lastActiveDate: res.lastActiveDate,
          });
        }
      });
    }
    return () => {
      active = false;
    };
  }, [currentUser?.email]);

  const currentStreak = liveStreak?.currentStreak ?? currentUser?.currentStreak ?? stats.streakDays ?? 0;
  const maxStreak = Math.max(liveStreak?.maxStreak ?? currentUser?.maxStreak ?? 0, currentStreak, stats.maxStreak ?? 0);
  const isStreakMaster = currentStreak >= 10 || maxStreak >= 10 || Boolean(liveStreak?.isStreakMaster);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    setValue: setProfileValue,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormData>({
    defaultValues: {
      name: candidateDisplayName,
      targetExam: profile.targetExam || currentUser?.targetExam || TARGET_EXAM_OPTIONS[0],
      institution: profile.institutionOrOrg || currentUser?.institutionOrOrg || '',
    },
  });

  // Sync when session user updates
  useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setProfileValue('name', currentUser.name);
      if (currentUser.targetExam) setProfileValue('targetExam', currentUser.targetExam);
      if (currentUser.institutionOrOrg) setProfileValue('institution', currentUser.institutionOrOrg);
    }
  }, [currentUser, setProfileValue]);

  const handleRequestResetAll = () => {
    Swal.fire({
      title: 'Reset All Local App Data?',
      text: 'This will permanently delete all your exam histories and statistics stored on this device.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Reset',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      reverseButtons: true
    }).then((res) => {
      if (res.isConfirmed) {
        onResetAllData();
      }
    });
  };

  const onSaveProfile: SubmitHandler<ProfileFormData> = (data) => {
    if (!data.name.trim()) {
      showToast('error', 'Name cannot be empty.');
      return;
    }
    const updated: UserProfile = {
      ...profile,
      name: data.name.trim(),
      targetExam: data.targetExam,
      institutionOrOrg: data.institution.trim()
    };
    onUpdateProfile(updated);
    setIsEditing(false);
    showToast('success', 'Profile updated successfully.');
  };

  const achievements = [
    {
      title: 'First Step',
      desc: 'Completed at least 1 mock exam',
      earned: stats.totalExams >= 1,
      icon: CheckCircle2
    },
    {
      title: 'Knowledge Builder',
      desc: 'Attempted 50+ total MCQs',
      earned: stats.totalQuestionsAttempted >= 50,
      icon: BookOpen
    },
    {
      title: 'Top Accuracy',
      desc: 'Achieved 80%+ accuracy',
      earned: stats.averageAccuracy >= 80,
      icon: Award
    },
    {
      title: '10-Day Streak Master',
      desc: 'Maintained 10+ days consecutive study streak',
      earned: isStreakMaster,
      icon: Flame
    }
  ];

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Authentication Card */}
      <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-cyan-950/40 rounded-2xl sm:rounded-3xl border border-emerald-500/20 dark:border-emerald-800/40 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Account Authentication
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60">
                  {isAuthenticated ? 'Active Session' : 'Guest Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAuthenticated
                  ? `Connected: ${currentUser?.email} (${currentUser?.role === 'admin' ? 'Administrator' : 'Candidate'})`
                  : 'Sign in to sync your exam results and rankings across devices.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  showToast('info', 'Signed out successfully.');
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm hover:from-emerald-700 hover:to-teal-700 transition-all cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Candidate Card (with special VIP theme if 10-day streak master) */}
      <div className={`rounded-2xl sm:rounded-3xl p-4 sm:p-5 transition-all shadow-xs relative overflow-hidden ${
        isStreakMaster
          ? 'bg-gradient-to-br from-amber-500/10 via-white to-orange-500/10 dark:from-[#0a1b2e] dark:via-[#071626] dark:to-[#1a1205] border-2 border-amber-400 dark:border-amber-500/70 shadow-lg shadow-amber-500/10'
          : 'bg-white dark:bg-[#071626] border border-cyan-100/80 dark:border-slate-800'
      }`}>
        {isStreakMaster && (
          <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow-xs flex items-center gap-1">
            <Crown className="w-3 h-3" />
            <span>Streak Master Profile</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Avatar with optional flame halo */}
            <div className={`relative shrink-0 ${isStreakMaster ? 'p-1 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-400 shadow-md shadow-orange-500/30' : ''}`}>
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#00C0F0] to-[#00A86B] text-white font-black text-xl flex items-center justify-center shrink-0 shadow-md">
                {candidateDisplayName ? candidateDisplayName.charAt(0).toUpperCase() : 'U'}
              </div>
              {isStreakMaster && (
                <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-1 rounded-full shadow-md border-2 border-white dark:border-slate-900 animate-pulse">
                  <Flame className="w-3.5 h-3.5 fill-white" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white truncate">
                  {candidateDisplayName}
                </h1>
                {isStreakMaster && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs inline-flex items-center gap-1">
                    <Flame className="w-3 h-3 fill-white" />
                    10-Day Streak Master
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#00C0F0] transition-colors cursor-pointer"
                  title="Edit profile"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                <span className="flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300">
                  <Target className="w-3.5 h-3.5 text-[#00C0F0]" />
                  <span>{profile.targetExam}</span>
                </span>
                {profile.institutionOrOrg && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      <span>{profile.institutionOrOrg}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Special 10-Day Streak Master Celebration Banner */}
        {isStreakMaster && (
          <div className="mt-4 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-yellow-500/15 border border-amber-400/40 text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Flame className="w-5 h-5 fill-white" />
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <span>Elite Streak Master Privilege Unlocked</span>
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                  You have built an extraordinary personal record of <b className="text-amber-600 dark:text-amber-400">{maxStreak} consecutive days</b> of preparation! Your profile now shines with the special Streak Master golden halo.
                </p>
              </div>
            </div>
            <div className="shrink-0 self-end sm:self-center">
              <span className="px-3 py-1 rounded-xl bg-amber-500 text-white text-xs font-black shadow-xs inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                Top 1% Persistent
              </span>
            </div>
          </div>
        )}

        {/* Edit Form Drawer */}
        {isEditing && (
          <form onSubmit={handleProfileSubmit(onSaveProfile)} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  {...registerProfile('name', { required: 'Name is required' })}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  placeholder="Enter full name"
                />
                {profileErrors.name && (
                  <p className="mt-1 text-[11px] text-rose-500 font-medium">{profileErrors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Exam
                </label>
                <select
                  {...registerProfile('targetExam')}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                >
                  {TARGET_EXAM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  University / Organization (Optional)
                </label>
                <input
                  type="text"
                  {...registerProfile('institution')}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  placeholder="e.g. BUET, DU, BRAC, or current company"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white font-bold text-sm shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 6-Stat Performance & Streak Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="bg-white dark:bg-[#071626] p-3 sm:p-4 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Total Tests</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5">
            {stats.totalExams}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 sm:p-4 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Questions</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5">
            {stats.totalQuestionsAttempted}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 sm:p-4 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Accuracy</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#00A86B] mt-0.5">
            {stats.averageAccuracy}%
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 sm:p-4 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Avg Score</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#00C0F0] mt-0.5">
            {stats.averageScore}
          </div>
        </div>

        {/* Current Active Streak (Now Streak) */}
        <div className="bg-gradient-to-br from-amber-50 to-orange-50/70 dark:from-amber-950/40 dark:to-orange-950/30 p-3 sm:p-4 rounded-2xl border border-amber-200/90 dark:border-amber-800/80 shadow-xs">
          <div className="text-xs text-amber-700 dark:text-amber-400 font-bold flex items-center justify-between">
            <span>Now Streak</span>
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5 flex items-baseline gap-1">
            <span>{currentStreak}</span>
            <span className="text-xs font-bold font-sans text-amber-700/80 dark:text-amber-300">Days</span>
          </div>
        </div>

        {/* Your Maximum Streak (All-Time Record) */}
        <div className="bg-gradient-to-br from-orange-50 to-rose-50/70 dark:from-orange-950/40 dark:to-rose-950/30 p-3 sm:p-4 rounded-2xl border border-orange-200/90 dark:border-orange-800/80 shadow-xs">
          <div className="text-xs text-orange-700 dark:text-orange-400 font-bold flex items-center justify-between">
            <span>Your Maximum Streak</span>
            <Trophy className="w-3.5 h-3.5 text-orange-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-orange-600 dark:text-orange-400 mt-0.5 flex items-baseline gap-1">
            <span>{maxStreak}</span>
            <span className="text-xs font-bold font-sans text-orange-700/80 dark:text-orange-300">Days ⚡</span>
          </div>
        </div>
      </div>

      {/* Streak Milestone & Consistency Roadmap */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-amber-200/80 dark:border-amber-900/40 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Flame className="w-4 h-4 fill-amber-500" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Daily Practice Streak Roadmap</span>
                {isStreakMaster && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                    Master Active
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Practice at least 1 mock exam every day to build your streak and unlock exclusive candidate badges.
              </p>
            </div>
          </div>
          <div className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl self-start sm:self-auto">
            All-Time High: <span className="text-amber-600 dark:text-amber-400 font-black">{maxStreak} Days</span>
          </div>
        </div>

        {/* Milestone Steps with Exact Profile Rewards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
          {[
            {
              days: 1,
              label: 'Aspirant Entry',
              reward: 'Daily streak counter & active exam tracking',
              icon: '🎯',
            },
            {
              days: 3,
              label: 'Momentum Drive',
              reward: 'Bronze Consistency badge on profile & results',
              icon: '⚡',
            },
            {
              days: 7,
              label: 'Habit Master',
              reward: '1-Week Dedication Shield & contest tiebreaker priority',
              icon: '🛡️',
            },
            {
              days: 10,
              label: '10-Day Streak Master',
              reward: 'VIP Golden Flame Avatar Halo, Amber Card & Master Crown',
              icon: '🔥',
              highlight: true,
            },
            {
              days: 30,
              label: 'IT Legend',
              reward: 'Diamond Crown badge & Platform Hall of Fame spot',
              icon: '👑',
            },
          ].map((m) => {
            const isUnlocked = maxStreak >= m.days || currentStreak >= m.days;
            return (
              <div
                key={m.days}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  isUnlocked
                    ? m.highlight
                      ? 'bg-gradient-to-b from-amber-500/20 to-orange-500/20 border-amber-400 dark:border-amber-500 text-amber-950 dark:text-amber-200 shadow-sm'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                    : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xl">{m.icon}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isUnlocked
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {isUnlocked ? '✓ Unlocked' : `${Math.max(0, m.days - currentStreak)}d left`}
                    </span>
                  </div>
                  <div className="text-xs font-black">{m.days} Days Streak</div>
                  <div className="text-[11px] font-bold mt-0.5 text-cyan-700 dark:text-cyan-300">{m.label}</div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Reward:</span> {m.reward}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Strong and Priority Topics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 shadow-xs space-y-2.5">
          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4.5 h-4.5 text-[#00A86B]" />
            <span>Strong Topics (&gt;75%)</span>
          </h3>

          {stats.strongTopics.length > 0 ? (
            <div className="space-y-2 pt-1">
              {stats.strongTopics.map((top, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 text-xs sm:text-sm border border-emerald-100 dark:border-emerald-900/50"
                >
                  <span className="font-semibold text-emerald-950 dark:text-emerald-200 truncate max-w-[170px]">{top}</span>
                  <span className="font-mono font-bold text-[#00A86B]">
                    {stats.topicPerformance[top]?.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-1">
              Complete more topic questions to reveal your strengths.
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 shadow-xs space-y-2.5">
          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5 text-rose-600 dark:text-rose-400" />
            <span>Priority Revision Topics (&lt;70%)</span>
          </h3>

          {stats.weakTopics.length > 0 ? (
            <div className="space-y-2 pt-1">
              {stats.weakTopics.map((top, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 text-xs sm:text-sm border border-rose-100 dark:border-rose-900/50"
                >
                  <span className="font-semibold text-rose-950 dark:text-rose-200 truncate max-w-[170px]">{top}</span>
                  <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                    {stats.topicPerformance[top]?.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-1">
              No weak areas detected! All tested topics are on track.
            </p>
          )}
        </div>
      </div>

      {/* Candidate Badges */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          Preparation Milestones &amp; Badges
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {achievements.map((ach, idx) => {
            const Icon = ach.icon;
            return (
              <div
                key={idx}
                className={`p-3 rounded-2xl border flex items-center gap-3 ${
                  ach.earned
                    ? 'border-cyan-300 dark:border-cyan-900/60 bg-cyan-50/50 dark:bg-cyan-950/20'
                    : 'border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 opacity-60'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    ach.earned
                      ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {ach.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {ach.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Danger Zone: Reset Data */}
      <div className="p-4 rounded-2xl border border-rose-200/80 dark:border-rose-950 bg-rose-50/30 dark:bg-rose-950/20 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-rose-900 dark:text-rose-200">
            Reset Exam History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clear all local exam history &amp; stats from this device
          </p>
        </div>

        <button
          type="button"
          onClick={handleRequestResetAll}
          className="min-h-[36px] px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors shrink-0 cursor-pointer"
        >
          Reset Data
        </button>
      </div>
    </div>
  );
};
