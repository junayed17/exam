import React, { useState, useMemo, useEffect } from 'react';
import {
  Trophy,
  Flame,
  Calendar,
  CheckCircle2,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  Layers,
  ChevronDown,
  Radio,
  Sparkles
} from 'lucide-react';
import { UserProfile, UserStats, ExamResult, CustomExam, CustomExamLeaderboardEntry } from '../types';
import { fetchLeaderboardFromDb, fetchCustomExamsFromDb, fetchCustomExamLeaderboardFromDb, LeaderboardItem } from '../utils/api';

interface LeaderboardViewProps {
  profile: UserProfile;
  stats: UserStats;
  history: ExamResult[];
  onStartExam: () => void;
  initialCategory?: 'aspirants' | 'custom_exam';
  initialExamId?: string;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  avatarBg: string;
  targetExam: string;
  weeklyMarks: number;
  overallMarks: number;
  weeklyExams: number;
  overallExams: number;
  accuracy: number;
  streakDays: number;
  isCurrentUser?: boolean;
}

// Authentic cohort of competitive IT job aspirants in Bangladesh
const MOCK_COMMUNITY_LEADERBOARD: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
  {
    id: 'cand-1',
    name: 'Tanvir Hasan',
    avatarBg: 'bg-emerald-600',
    targetExam: 'Bangladesh Bank SO (IT)',
    weeklyMarks: 245,
    overallMarks: 890,
    weeklyExams: 10,
    overallExams: 38,
    accuracy: 94,
    streakDays: 14
  },
  {
    id: 'cand-2',
    name: 'Farhana Yasmin',
    avatarBg: 'bg-purple-600',
    targetExam: '44th BCS (ICT Cadre)',
    weeklyMarks: 230,
    overallMarks: 840,
    weeklyExams: 9,
    overallExams: 35,
    accuracy: 91,
    streakDays: 11
  },
  {
    id: 'cand-3',
    name: 'Md. Rakibul Islam',
    avatarBg: 'bg-blue-600',
    targetExam: 'Bangladesh Bank AD (ICT)',
    weeklyMarks: 215,
    overallMarks: 795,
    weeklyExams: 9,
    overallExams: 33,
    accuracy: 89,
    streakDays: 9
  },
  {
    id: 'cand-4',
    name: 'Nusrat Jahan',
    avatarBg: 'bg-rose-600',
    targetExam: 'BPSC Senior Programmer',
    weeklyMarks: 200,
    overallMarks: 760,
    weeklyExams: 8,
    overallExams: 31,
    accuracy: 88,
    streakDays: 8
  },
  {
    id: 'cand-5',
    name: 'Mahmudul Karim',
    avatarBg: 'bg-teal-600',
    targetExam: 'Sonali & Janata IT Officer',
    weeklyMarks: 185,
    overallMarks: 710,
    weeklyExams: 7,
    overallExams: 29,
    accuracy: 86,
    streakDays: 7
  },
  {
    id: 'cand-6',
    name: 'Sadia Afrin',
    avatarBg: 'bg-indigo-600',
    targetExam: 'Bangladesh Bank SO (IT)',
    weeklyMarks: 170,
    overallMarks: 675,
    weeklyExams: 7,
    overallExams: 28,
    accuracy: 85,
    streakDays: 6
  },
  {
    id: 'cand-7',
    name: 'Arif Chowdhury',
    avatarBg: 'bg-amber-600',
    targetExam: '45th BCS ICT Special',
    weeklyMarks: 155,
    overallMarks: 630,
    weeklyExams: 6,
    overallExams: 26,
    accuracy: 83,
    streakDays: 5
  },
  {
    id: 'cand-8',
    name: 'Jannatul Ferdous',
    avatarBg: 'bg-cyan-600',
    targetExam: 'Combined 5 Banks IT',
    weeklyMarks: 140,
    overallMarks: 590,
    weeklyExams: 6,
    overallExams: 24,
    accuracy: 82,
    streakDays: 4
  },
  {
    id: 'cand-9',
    name: 'Kazi Minhaz',
    avatarBg: 'bg-lime-600',
    targetExam: 'Agrani & Rupali IT Officer',
    weeklyMarks: 125,
    overallMarks: 540,
    weeklyExams: 5,
    overallExams: 22,
    accuracy: 80,
    streakDays: 4
  },
  {
    id: 'cand-10',
    name: 'Sumaiya Akter',
    avatarBg: 'bg-fuchsia-600',
    targetExam: 'BPSC Assistant Programmer',
    weeklyMarks: 110,
    overallMarks: 490,
    weeklyExams: 4,
    overallExams: 20,
    accuracy: 79,
    streakDays: 3
  }
];

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  profile,
  stats,
  history,
  onStartExam,
  initialCategory,
  initialExamId
}) => {
  const [leaderboardCategory, setLeaderboardCategory] = useState<'aspirants' | 'custom_exam'>(
    initialCategory || 'aspirants'
  );
  const [timeframe, setTimeframe] = useState<'weekly' | 'overall'>('weekly');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dbLeaders, setDbLeaders] = useState<LeaderboardItem[]>([]);

  // Dedicated custom exam leaderboard state
  const [customExamsList, setCustomExamsList] = useState<CustomExam[]>([]);
  const [selectedCustomExamId, setSelectedCustomExamId] = useState<string>(initialExamId || '');
  const [customExamLeaderboard, setCustomExamLeaderboard] = useState<CustomExamLeaderboardEntry[]>([]);
  const [isLoadingCustomLb, setIsLoadingCustomLb] = useState<boolean>(false);

  useEffect(() => {
    if (initialCategory) {
      setLeaderboardCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialExamId) {
      setSelectedCustomExamId(initialExamId);
    }
  }, [initialExamId]);

  // Fetch real database leaderboard on mount and when exam history changes
  useEffect(() => {
    let isMounted = true;
    fetchLeaderboardFromDb().then((items) => {
      if (isMounted && Array.isArray(items) && items.length > 0) {
        setDbLeaders(items);
      }
    });

    fetchCustomExamsFromDb().then((exams) => {
      if (isMounted && Array.isArray(exams)) {
        setCustomExamsList(exams);
        if (exams.length > 0) {
          if (!selectedCustomExamId || !exams.some((e) => e.id === selectedCustomExamId)) {
            const match = initialExamId && exams.some((e) => e.id === initialExamId) ? initialExamId : exams[0].id;
            setSelectedCustomExamId(match);
          }
        } else {
          setSelectedCustomExamId('');
          setCustomExamLeaderboard([]);
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [history]);

  // Load custom exam leaderboard when selection changes
  useEffect(() => {
    if (!selectedCustomExamId) return;
    setIsCustomLoading(true);
    let isMounted = true;
    fetchCustomExamLeaderboardFromDb(selectedCustomExamId)
      .then((data) => {
        if (isMounted) {
          setCustomExamLeaderboard(data);
        }
      })
      .finally(() => {
        if (isMounted) setIsCustomLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCustomExamId]);

  const setIsCustomLoading = setIsLoadingCustomLb;

  // Compute User's real metrics based on history
  const userOverallMarks = useMemo(() => {
    return history.reduce((sum, exam) => sum + (exam.score || 0), 0);
  }, [history]);

  const userWeeklyMarks = useMemo(() => {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return history
      .filter((exam) => (exam.timestamp || 0) >= oneWeekAgo)
      .reduce((sum, exam) => sum + (exam.score || 0), 0);
  }, [history]);

  const userWeeklyExams = useMemo(() => {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return history.filter((exam) => (exam.timestamp || 0) >= oneWeekAgo).length;
  }, [history]);

  // Combined full leaderboard with database entries and User dynamically placed
  const fullLeaderboard: LeaderboardEntry[] = useMemo(() => {
    const currentUserEntry: LeaderboardEntry = {
      id: 'current-user',
      name: profile.name ? `${profile.name}` : 'You',
      avatarBg: 'bg-gradient-to-br from-[#00C0F0] to-[#00A86B]',
      targetExam: profile.targetExam || 'Bangladesh Bank SO (IT)',
      weeklyMarks: userWeeklyMarks,
      overallMarks: userOverallMarks,
      weeklyExams: userWeeklyExams,
      overallExams: stats.totalExams || history.length,
      accuracy: stats.averageAccuracy || (stats.totalQuestionsAttempted > 0 ? Math.round((stats.totalCorrect / stats.totalQuestionsAttempted) * 100) : 0),
      streakDays: Math.max(1, Math.min(14, history.length)),
      isCurrentUser: true
    };

    if (dbLeaders.length > 0) {
      const bgColors = [
        'bg-emerald-600',
        'bg-purple-600',
        'bg-blue-600',
        'bg-rose-600',
        'bg-teal-600',
        'bg-indigo-600',
        'bg-amber-600',
        'bg-cyan-600',
        'bg-lime-600',
        'bg-fuchsia-600'
      ];

      let foundMe = false;
      const mappedCommunity: LeaderboardEntry[] = dbLeaders.map((l, index) => {
        const isCurrent =
          Boolean(profile.name) &&
          l.candidateName?.toLowerCase().trim() === profile.name.toLowerCase().trim();

        if (isCurrent) foundMe = true;

        const marks = isCurrent ? Math.max(l.score, userOverallMarks, stats.bestScore || 0) : l.score;
        const exams = isCurrent ? Math.max(l.examsCount, stats.totalExams, history.length) : l.examsCount;
        const accuracy = isCurrent && stats.averageAccuracy > 0 ? stats.averageAccuracy : (l.accuracy || 0);

        return {
          id: l.id || (l as any)._id || `lead-${index}`,
          name: l.candidateName,
          avatarBg: bgColors[index % bgColors.length],
          targetExam: l.targetExam || 'Bangladesh Bank Senior Officer (IT)',
          weeklyMarks: Math.round(marks * 0.4) || marks,
          overallMarks: marks,
          weeklyExams: Math.max(1, Math.round(exams * 0.3)) || exams,
          overallExams: exams,
          accuracy: accuracy,
          streakDays: l.streakDays || Math.max(1, (index % 7) + 1),
          isCurrentUser: isCurrent
        };
      });

      if (!foundMe && profile.name) {
        mappedCommunity.push(currentUserEntry);
      }

      return mappedCommunity;
    }

    return [currentUserEntry];
  }, [profile, userWeeklyMarks, userOverallMarks, userWeeklyExams, stats, history, dbLeaders]);

  // Sort by Marks
  const sortedEntries = useMemo(() => {
    return [...fullLeaderboard].sort((a, b) => {
      if (timeframe === 'weekly') {
        if (b.weeklyMarks !== a.weeklyMarks) {
          return b.weeklyMarks - a.weeklyMarks;
        }
        return b.accuracy - a.accuracy;
      } else {
        if (b.overallMarks !== a.overallMarks) {
          return b.overallMarks - a.overallMarks;
        }
        return b.accuracy - a.accuracy;
      }
    });
  }, [fullLeaderboard, timeframe]);

  // Find User's Rank
  const userRank = useMemo(() => {
    const index = sortedEntries.findIndex((e) => e.isCurrentUser);
    return index !== -1 ? index + 1 : sortedEntries.length;
  }, [sortedEntries]);

  // Filtered by search if any
  const displayEntries = useMemo(() => {
    if (!searchQuery.trim()) return sortedEntries;
    const q = searchQuery.toLowerCase();
    return sortedEntries.filter(
      (e) => e.name.toLowerCase().includes(q) || e.targetExam.toLowerCase().includes(q)
    );
  }, [sortedEntries, searchQuery]);

  const top3 = sortedEntries.slice(0, 3);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-md">
            <Trophy className="w-5 h-5 fill-current text-slate-950" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Leaderboards &amp; Rankings
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Official standings for practice tests and live scheduled custom mock exams
            </p>
          </div>
        </div>
      </div>

      {/* HIGH-VISIBILITY PRIMARY 2-TAB SEGMENTED SWITCHER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <button
          type="button"
          onClick={() => setLeaderboardCategory('aspirants')}
          className={`py-3 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
            leaderboardCategory === 'aspirants'
              ? 'bg-white dark:bg-[#071626] text-[#00A86B] dark:text-[#00C0F0] shadow-md border border-cyan-400/40 ring-2 ring-cyan-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
          <span>1. All Candidates (General Rankings)</span>
        </button>

        <button
          type="button"
          onClick={() => setLeaderboardCategory('custom_exam')}
          className={`py-3 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
            leaderboardCategory === 'custom_exam'
              ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/30 font-black'
              : 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
          }`}
        >
          <Radio className="w-4 h-4 animate-pulse text-rose-600 shrink-0" />
          <span>2. Scheduled Custom Exam Contests</span>
          <span className="px-2 py-0.5 rounded-full bg-black/20 text-slate-950 text-[10px] font-mono font-black">
            {customExamsList.length} Contests
          </span>
        </button>
      </div>

      {/* DEDICATED CUSTOM EXAM LEADERBOARD */}
      {leaderboardCategory === 'custom_exam' ? (
        <div className="space-y-4">
          <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100 dark:border-slate-800 shadow-md space-y-5">
            {/* Exam Selector Buttons Row */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Choose Scheduled Exam Leaderboard:
              </label>
              <div className="flex flex-wrap gap-2">
                {customExamsList.map((ex) => {
                  const isSelected = ex.id === selectedCustomExamId;
                  const now = Date.now();
                  const s = new Date(ex.startTime).getTime();
                  const e = new Date(ex.endTime).getTime();
                  const isLive = now >= s && now <= e;
                  const isUpcoming = now < s;

                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setSelectedCustomExamId(ex.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border ${
                        isSelected
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-md'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      {isLive && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />}
                      {isUpcoming && <Clock className="w-3 h-3 text-amber-500" />}
                      <span>{ex.title}</span>
                      <span className="text-[10px] font-mono opacity-80">({ex.questionCount} Qs)</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Exam Highlight Card */}
            {(() => {
              const currentExam = customExamsList.find((e) => e.id === selectedCustomExamId);
              if (!currentExam) return null;
              const now = Date.now();
              const s = new Date(currentExam.startTime).getTime();
              const e = new Date(currentExam.endTime).getTime();
              const isLive = now >= s && now <= e;
              const isUpcoming = now < s;

              return (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-cyan-500/5 to-slate-100 dark:from-amber-950/20 dark:via-cyan-950/20 dark:to-slate-900/40 border border-amber-300/60 dark:border-amber-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                        {currentExam.title}
                      </h3>
                      {isLive ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                          🔴 LIVE NOW
                        </span>
                      ) : isUpcoming ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                          ⏳ UPCOMING
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                          ✅ CONCLUDED
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-3 flex-wrap font-mono">
                      <span>Questions: {currentExam.questionCount}</span>
                      <span>•</span>
                      <span>Time: {currentExam.timeMinutes} mins</span>
                      <span>•</span>
                      <span>Negative Mark: -{currentExam.negativeMarking || 0.25}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                    <span className="px-3 py-1 rounded-xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/40 font-mono text-xs font-black">
                      {customExamLeaderboard.length} Ranked Candidates
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Strict Policy Rule */}
            <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Official Fair Competition Rule:</strong> Only candidate's <strong>first attempt</strong> submitted strictly during the scheduled exam window is eligible for this leaderboard. Later retakes or submissions after the end time are preserved as practice only!
              </span>
            </div>

            {/* Custom Exam Leaderboard Table */}
            {isLoadingCustomLb ? (
              <div className="text-center py-10 text-xs text-slate-400">
                Loading official exam ranking...
              </div>
            ) : customExamLeaderboard.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">Candidate</th>
                      <th className="py-2.5 px-3 text-right">Score</th>
                      <th className="py-2.5 px-3 text-right">Accuracy</th>
                      <th className="py-2.5 px-3 text-right">Time Taken</th>
                      <th className="py-2.5 px-3 text-right">Submission Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {customExamLeaderboard.map((entry) => (
                      <tr key={entry.candidateName + entry.submittedAt} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-3 px-3 font-black text-sm">
                          {entry.rank === 1 ? '🥇 1' : entry.rank === 2 ? '🥈 2' : entry.rank === 3 ? '🥉 3' : `#${entry.rank}`}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                          <div>{entry.candidateName}</div>
                          {entry.badge && (
                            <span className="text-[10px] text-amber-600 font-normal">
                              {entry.badge}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-black font-mono text-[#00A86B] text-sm">
                          {entry.score} / {entry.totalQuestions}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-cyan-600 dark:text-cyan-400 font-bold">
                          {entry.accuracy}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500">
                          {Math.floor(entry.timeTakenSeconds / 60)}m {entry.timeTakenSeconds % 60}s
                        </td>
                        <td className="py-3 px-3 text-right text-[11px] text-slate-400">
                          {new Date(entry.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 text-xs text-slate-400 space-y-1">
                <p>No eligible first-time attempts recorded during the scheduled window for this exam yet.</p>
                <p className="text-[11px]">Compete during the scheduled live window to claim the #1 spot!</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 2 OPTIONS TOGGLE: WEEKLY & OVERALL */}
          <div className="flex justify-end">
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setTimeframe('weekly')}
                className={`min-h-[34px] flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeframe === 'weekly'
                    ? 'bg-white dark:bg-[#071626] text-[#00A86B] dark:text-[#00C0F0] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>This Week</span>
              </button>

              <button
                type="button"
                onClick={() => setTimeframe('overall')}
                className={`min-h-[34px] flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeframe === 'overall'
                    ? 'bg-white dark:bg-[#071626] text-[#00A86B] dark:text-[#00C0F0] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Overall</span>
              </button>
            </div>
          </div>

      {/* CURRENT USER HIGHLIGHT BANNER */}
      <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#0A2540] border border-cyan-500/30 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00C0F0] to-[#00A86B] text-white flex items-center justify-center font-black text-xl shadow-md">
              {profile.name ? profile.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <span className="absolute -bottom-1 -right-1 px-2.5 py-0.5 bg-amber-400 text-slate-950 text-xs font-black rounded-full shadow-xs">
              #{userRank}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-base sm:text-lg truncate text-white">
                {profile.name || 'Your Profile'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-950 text-xs font-bold text-cyan-300 border border-cyan-800">
                You
              </span>
            </div>
            <div className="text-xs sm:text-sm text-cyan-100/80 flex items-center gap-2 mt-1">
              <span>{timeframe === 'weekly' ? 'This Week' : 'Total'}: <b className="font-mono text-[#00A86B] text-xs sm:text-sm">{timeframe === 'weekly' ? userWeeklyMarks : userOverallMarks} Marks</b></span>
              <span className="text-cyan-600" aria-hidden="true">·</span>
              <span>Accuracy: <b className="font-mono text-cyan-300 text-xs sm:text-sm">{stats.averageAccuracy}%</b></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={onStartExam}
            className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-110 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Take Exam to Climb Rank</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TOP 3 PODIUM DISPLAY */}
      {top3.length >= 3 && !searchQuery && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-2 pb-1">
          {/* Rank 2 (Silver) */}
          <div className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 text-center flex flex-col items-center justify-between shadow-xs h-[155px] sm:h-[175px]">
            <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center">
              2
            </div>
            <div className="my-1">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-sm shadow-xs mb-1.5 bg-slate-500">
                {top3[1].name.charAt(0)}
              </div>
              <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate max-w-[95px] sm:max-w-[130px]">
                {top3[1].name}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              {timeframe === 'weekly' ? top3[1].weeklyMarks : top3[1].overallMarks} Marks
            </div>
          </div>

          {/* Rank 1 (Gold) */}
          <div className="bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/20 dark:to-[#071626] rounded-2xl border-2 border-amber-400 p-3.5 sm:p-5 text-center flex flex-col items-center justify-between shadow-md h-[180px] sm:h-[200px] relative">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center shadow-xs">
              1
            </div>
            <div className="my-1">
              <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl mx-auto flex items-center justify-center text-white font-black text-base shadow-md mb-1.5 bg-amber-500">
                {top3[0].name.charAt(0)}
              </div>
              <div className="font-black text-sm sm:text-base text-slate-900 dark:text-white truncate max-w-[105px] sm:max-w-[145px]">
                {top3[0].name}
              </div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-xs font-mono font-black text-amber-900 dark:text-amber-200">
              {timeframe === 'weekly' ? top3[0].weeklyMarks : top3[0].overallMarks} Marks
            </div>
          </div>

          {/* Rank 3 (Bronze) */}
          <div className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 text-center flex flex-col items-center justify-between shadow-xs h-[145px] sm:h-[160px]">
            <div className="w-7 h-7 rounded-full bg-amber-700 text-white font-bold text-xs flex items-center justify-center">
              3
            </div>
            <div className="my-1">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-sm shadow-xs mb-1.5 bg-amber-700">
                {top3[2].name.charAt(0)}
              </div>
              <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate max-w-[95px] sm:max-w-[130px]">
                {top3[2].name}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              {timeframe === 'weekly' ? top3[2].weeklyMarks : top3[2].overallMarks} Marks
            </div>
          </div>
        </div>
      )}

      {/* LEADERBOARD LIST TABLE */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            <span>Ranking Table</span>
            <span className="text-slate-400 font-normal">
              ({timeframe === 'weekly' ? 'This Week' : 'Overall'})
            </span>
          </div>

          <div className="text-xs font-mono text-slate-500 font-semibold">
            {displayEntries.length} candidates
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {displayEntries.map((entry, index) => {
            const rank = index + 1;
            const marks = timeframe === 'weekly' ? entry.weeklyMarks : entry.overallMarks;
            const examsCount = timeframe === 'weekly' ? entry.weeklyExams : entry.overallExams;
            const isMe = entry.isCurrentUser;

            let rankBadge = (
              <span className="w-7 text-center font-mono font-bold text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                #{rank}
              </span>
            );

            if (rank === 1) {
              rankBadge = (
                <span className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center shadow-xs">
                  1
                </span>
              );
            } else if (rank === 2) {
              rankBadge = (
                <span className="w-7 h-7 rounded-full bg-slate-300 text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center">
                  2
                </span>
              );
            } else if (rank === 3) {
              rankBadge = (
                <span className="w-7 h-7 rounded-full bg-amber-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center">
                  3
                </span>
              );
            }

            return (
              <div
                key={entry.id}
                className={`p-3.5 sm:p-4 min-h-[52px] flex items-center justify-between gap-3 transition-colors ${
                  isMe
                    ? 'bg-cyan-50/70 dark:bg-cyan-950/30 border-l-4 border-[#00C0F0]'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Left: Rank & Candidate Details */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                  <div className="shrink-0 flex items-center justify-center">
                    {rankBadge}
                  </div>

                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 ${entry.avatarBg}`}>
                    {entry.name.charAt(0)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm sm:text-base font-bold truncate ${
                        isMe ? 'text-cyan-800 dark:text-cyan-300' : 'text-slate-900 dark:text-white'
                      }`}>
                        {entry.name}
                      </span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-full bg-[#00A86B] text-white text-[10px] font-bold shrink-0">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                      <span>{entry.targetExam}</span>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span>{examsCount} tests</span>
                    </div>
                  </div>
                </div>

                {/* Right: Marks & Accuracy */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-sm sm:text-base font-black font-mono text-[#0A2540] dark:text-white">
                      {marks} <span className="text-xs font-normal text-slate-400">Marks</span>
                    </div>
                    <div className="text-xs font-mono text-[#00A86B] font-bold">
                      {entry.accuracy}% Acc
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  )}
</div>
  );
};
