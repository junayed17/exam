import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import { UserStats, ExamResult, UserProfile, ExamConfig, CustomExam, CustomExamLeaderboardEntry } from '../types';
import { HeroBanner } from '../components/HeroBanner';
import { PerformanceTrendChart, SubjectAccuracyChart, AnswerDistributionChart } from '../components/Chart';
import {
  fetchCustomExamsFromDb,
  fetchCustomExamByIdFromDb,
  fetchCustomExamLeaderboardFromDb
} from '../utils/api';
import { exportExamResultToPdf } from '../utils/pdfExporter';
import {
  FileQuestion,
  Award,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Target,
  Zap,
  Sparkles,
  BarChart3,
  History,
  Search,
  Filter,
  Trash2,
  Calendar,
  Clock,
  Check,
  XCircle,
  Users,
  Trophy,
  X,
  ShieldCheck,
  Flame,
  FileDown
} from 'lucide-react';

interface DashboardViewProps {
  stats: UserStats;
  profile: UserProfile;
  recentExams: ExamResult[];
  onStartPresetExam: (config: ExamConfig, preselectedQuestions?: any[]) => void;
  onNavigate: (tab: string) => void;
  onViewResult: (exam: ExamResult) => void;
  history?: ExamResult[];
  onClearHistory?: () => void;
  initialSection?: 'overview' | 'analytics' | 'history';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  profile,
  recentExams,
  onStartPresetExam,
  onNavigate,
  onViewResult,
  history,
  onClearHistory,
  initialSection = 'overview'
}) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'analytics' | 'history'>(initialSection);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyFilterDiff, setHistoryFilterDiff] = useState<string>('All');

  // Popular Scheduled Exams state
  const [scheduledExams, setScheduledExams] = useState<CustomExam[]>([]);
  const [isLoadingScheduledExams, setIsLoadingScheduledExams] = useState<boolean>(true);
  const [selectedLbExam, setSelectedLbExam] = useState<CustomExam | null>(null);
  const [lbData, setLbData] = useState<CustomExamLeaderboardEntry[]>([]);
  const [isLoadingLb, setIsLoadingLb] = useState<boolean>(false);

  // Synchronize when initialSection changes
  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  // Load scheduled competitive exams from database
  useEffect(() => {
    let isMounted = true;
    setIsLoadingScheduledExams(true);
    fetchCustomExamsFromDb()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setScheduledExams(data);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingScheduledExams(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Esc key closes leaderboard modal and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedLbExam) {
        setSelectedLbExam(null);
      }
    };
    if (selectedLbExam) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [selectedLbExam]);

  const historyList = useMemo(() => {
    return Array.isArray(history) && history.length > 0 ? history : recentExams;
  }, [history, recentExams]);

  // Analytics trend data
  const trendData = useMemo(() => {
    return [...historyList]
      .reverse()
      .map((item, idx) => ({
        label: `T${idx + 1}`,
        score: item.score,
        percentage: item.percentage,
        date: item.date
      }));
  }, [historyList]);

  // Analytics subject accuracy data
  const subjectChartData = useMemo(() => {
    return Object.entries(stats.subjectPerformance)
      .map(([name, data]) => ({
        name,
        accuracy: data.accuracy,
        attempted: data.attempted,
        correct: data.correct
      }))
      .sort((a, b) => b.accuracy - a.accuracy);
  }, [stats.subjectPerformance]);

  // Filtered history list
  const filteredHistory = useMemo(() => {
    return historyList.filter((item) => {
      const q = historySearchQuery.toLowerCase();
      const matchesSearch =
        item.examTitle.toLowerCase().includes(q) ||
        item.config.subjects.some((s) => s.toLowerCase().includes(q));

      const matchesDiff =
        historyFilterDiff === 'All' || item.config.difficulty === historyFilterDiff;

      return matchesSearch && matchesDiff;
    });
  }, [historyList, historySearchQuery, historyFilterDiff]);

  const handleStartExamFromCard = async (exam: CustomExam) => {
    let examQuestions = exam.questions;
    if (!examQuestions || examQuestions.length === 0) {
      try {
        const fullExam = await fetchCustomExamByIdFromDb(exam.id);
        if (fullExam && Array.isArray(fullExam.questions) && fullExam.questions.length > 0) {
          examQuestions = fullExam.questions;
        }
      } catch (err) {
        console.warn('Could not load custom exam questions:', err);
      }
    }

    const config: ExamConfig = {
      examTitle: exam.title,
      questionCount: examQuestions && examQuestions.length > 0 ? examQuestions.length : exam.questionCount,
      timeMinutes: exam.timeMinutes,
      subjects: exam.subjects,
      topics: exam.topics || [],
      difficulty: 'Mixed',
      randomQuestions: false,
      randomOptions: false,
      customExamId: exam.id,
    };

    onStartPresetExam(config, examQuestions);
  };

  const handleOpenLeaderboard = async (exam: CustomExam) => {
    setSelectedLbExam(exam);
    setIsLoadingLb(true);
    try {
      const data = await fetchCustomExamLeaderboardFromDb(exam.id);
      setLbData(Array.isArray(data) ? data : []);
    } catch {
      setLbData([]);
    } finally {
      setIsLoadingLb(false);
    }
  };

  const handleRequestClearHistory = () => {
    Swal.fire({
      title: 'Clear All Exam History?',
      text: 'This action will permanently delete all past mock exam logs from your device.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Clear All',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      reverseButtons: true
    }).then((res) => {
      if (res.isConfirmed && onClearHistory) {
        onClearHistory();
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Official IT Prep BD Hero Banner */}
      <HeroBanner profile={profile} onNavigate={onNavigate} />

      {/* Integrated Dashboard Section Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#071626] border border-cyan-100/80 dark:border-slate-800 shadow-xs overflow-x-auto sm:overflow-x-visible no-scrollbar flex-nowrap sm:flex-wrap">
        <button
          type="button"
          onClick={() => setActiveSection('overview')}
          className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeSection === 'overview'
              ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Dashboard Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('analytics')}
          className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeSection === 'analytics'
              ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Analytics &amp; Trends</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('history')}
          className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeSection === 'history'
              ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Exam History ({historyList.length})</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* SECTION 1: OVERVIEW */}
      {/* ===================================================================== */}
      {activeSection === 'overview' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Primary Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Total Tests</span>
                <FileQuestion className="w-4.5 h-4.5 text-[#00C0F0]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#0A2540] dark:text-white tabular-nums">
                {stats.totalExams}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                Completed tests
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Questions</span>
                <Target className="w-4.5 h-4.5 text-[#00A86B]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#0A2540] dark:text-white tabular-nums">
                {stats.totalQuestionsAttempted}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                Total answered
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Avg Accuracy</span>
                <TrendingUp className="w-4.5 h-4.5 text-[#00A86B]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#00A86B] tabular-nums">
                {stats.averageAccuracy}%
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                {stats.totalCorrect} correct answers
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Average Marks</span>
                <Award className="w-4.5 h-4.5 text-amber-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#0A2540] dark:text-white tabular-nums">
                {stats.averageScore}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                Points per exam
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Best Score</span>
                <Sparkles className="w-4.5 h-4.5 text-[#00C0F0]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#00C0F0] tabular-nums">
                {stats.bestScore}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                Personal best
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50/70 dark:from-amber-950/40 dark:to-orange-950/30 rounded-2xl border border-amber-300/80 dark:border-amber-800/80 p-4 sm:p-5 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-amber-800 dark:text-amber-400 mb-1.5">
                <span className="text-xs sm:text-sm font-bold">Daily Streak</span>
                <Flame className="w-4.5 h-4.5 text-amber-500 fill-amber-500 animate-pulse" />
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-400 tabular-nums flex items-baseline gap-1">
                <span>{stats.streakDays}</span>
                <span className="text-xs font-bold font-sans text-amber-700/80 dark:text-amber-300">
                  {stats.streakDays === 1 ? 'Day' : 'Days'}
                </span>
              </div>
              <div className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-1 font-medium truncate">
                {stats.isStreakActiveToday ? '🔥 Active (Exam taken within 24h)' : '⚡ Complete an exam to keep streak!'}
              </div>
            </div>
          </div>

          {/* Quick Access to Analytics & History Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div
              onClick={() => setActiveSection('analytics')}
              className="p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-emerald-500/10 to-transparent dark:from-cyan-950/40 dark:to-slate-900 border border-cyan-200/80 dark:border-cyan-800/40 hover:border-cyan-400 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 transition-colors">
                    Performance Analytics
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    View score trends, accuracy by subject, and test statistics
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>

            <div
              onClick={() => setActiveSection('history')}
              className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-transparent dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-400 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                    Full Exam History ({historyList.length})
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Search and review all your past exam answer sheets
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Popular Scheduled Exams (Replaces Old Presets per user request) */}
          <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100/80 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#00A86B]" />
                  <span>Trending Competitions</span>
                </div>
                <h2 className="text-base sm:text-lg md:text-xl font-bold text-slate-900 dark:text-white">
                  Popular Scheduled Exams
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Competitive mock exams with active participation counters and official leaderboards
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="text-xs sm:text-sm font-bold text-[#00C0F0] dark:text-cyan-400 hover:text-cyan-600 flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>Custom Exam</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {isLoadingScheduledExams ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading scheduled exams...
              </div>
            ) : scheduledExams.length === 0 ? (
              <div className="p-8 text-center text-xs sm:text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                No scheduled exams active right now. Visit the Custom Exam section to configure one!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {scheduledExams.map((exam) => {
                  const now = Date.now();
                  const start = new Date(exam.startTime).getTime();
                  const end = new Date(exam.endTime).getTime();
                  const isLive = now >= start && now <= end;
                  const isUpcoming = now < start;

                  const totalAttempts = typeof exam.participantsCount === 'number' ? exam.participantsCount : 0;

                  return (
                    <div
                      key={exam.id}
                      className="bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 hover:border-cyan-500 dark:hover:border-cyan-500 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Status + Total Candidates Participated */}
                        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                          {isLive ? (
                            <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white animate-pulse shadow-xs flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                              LIVE NOW
                            </span>
                          ) : isUpcoming ? (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500 text-white flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              UPCOMING
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              OPEN FOR PRACTICE
                            </span>
                          )}

                          {/* Candidates count who took the exam */}
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-100/90 dark:bg-cyan-950/80 text-[11px] font-bold text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/80">
                            <Users className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                            <span>{totalAttempts} {totalAttempts === 1 ? 'Candidate' : 'Candidates'} Took Exam</span>
                          </div>
                        </div>

                        {/* Exam Title */}
                        <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-snug">
                          {exam.title}
                        </h3>

                        {/* Description */}
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                          {exam.description || 'Authentic IT exam modeling Bangladesh Bank & competitive questions.'}
                        </p>

                        {/* Specs Chips */}
                        <div className="flex items-center gap-2 mt-3 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            {exam.questionCount} Qs
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            {exam.timeMinutes} Mins
                          </span>
                          {exam.negativeMarking > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-rose-600 dark:text-rose-400">
                              -{exam.negativeMarking} Neg
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom Footer Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenLeaderboard(exam)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-300 hover:text-amber-600 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          title="View Official Leaderboard Rankings"
                        >
                          <Trophy className="w-3.5 h-3.5 text-amber-500" />
                          <span>Ranks</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartExamFromCard(exam)}
                          className="min-h-[38px] px-3.5 py-1.5 bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-110 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Zap className="w-4 h-4" />
                          <span>{isLive ? 'Participate Live' : isUpcoming ? 'Start Session' : 'Practice Exam'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Two Columns: Strong/Weak Topics & Recent Exams */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Strong & Weak Topics */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4.5 h-4.5 text-[#00A86B]" />
                  <span>Strong Topics (&gt;75%)</span>
                </h3>

                {stats.strongTopics.length > 0 ? (
                  <div className="space-y-2">
                    {stats.strongTopics.slice(0, 4).map((topic, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 border border-emerald-100 dark:border-emerald-900/50"
                      >
                        <span className="font-semibold truncate max-w-[180px]">{topic}</span>
                        <span className="font-mono font-bold shrink-0 text-[#00A86B]">
                          {stats.topicPerformance[topic]?.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-1 font-medium">
                    Complete more exams to discover your strongest topics.
                  </p>
                )}

                <div className="my-3.5 border-t border-slate-100 dark:border-slate-800" />

                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <AlertCircle className="w-4.5 h-4.5 text-rose-600 dark:text-rose-400" />
                  <span>Priority Revision (&lt;70%)</span>
                </h3>

                {stats.weakTopics.length > 0 ? (
                  <div className="space-y-2">
                    {stats.weakTopics.slice(0, 4).map((topic, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 text-xs sm:text-sm text-rose-950 dark:text-rose-200 border border-rose-100 dark:border-rose-900/50"
                      >
                        <span className="font-semibold truncate max-w-[180px]">{topic}</span>
                        <span className="font-mono font-bold shrink-0 text-rose-700 dark:text-rose-400">
                          {stats.topicPerformance[topic]?.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-1 font-medium">
                    No weak topics detected yet. Keep up the high standard!
                  </p>
                )}
              </div>
            </div>

            {/* Recent Exams Log */}
            <div className="lg:col-span-2 bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">Recent Exams</h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Tap any exam to review answers, scores, and explanations
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('history')}
                    className="text-xs sm:text-sm font-bold text-[#00C0F0] dark:text-cyan-400 hover:text-cyan-600 cursor-pointer"
                  >
                    View All ({historyList.length})
                  </button>
                </div>

                {recentExams.length === 0 ? (
                  <div className="p-8 text-center text-xs sm:text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    No exams taken yet. Start with a popular scheduled exam above!
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentExams.slice(0, 5).map((exam) => {
                      let badge = 'text-[#00C0F0] bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-300';
                      if (exam.accuracy >= 80) {
                        badge = 'text-[#00A86B] bg-emerald-50 dark:bg-emerald-950/60';
                      } else if (exam.accuracy < 60) {
                        badge = 'text-rose-700 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300';
                      }

                      return (
                        <div
                          key={exam.id}
                          onClick={() => onViewResult(exam)}
                          className="py-3.5 px-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                                {exam.examTitle}
                              </h4>
                              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${badge}`}>
                                {exam.accuracy}%
                              </span>
                            </div>
                            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate flex items-center gap-2 mt-1">
                              <span>{exam.date}</span>
                              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                              <span>{exam.totalQuestions} Qs</span>
                              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                              <span>{Math.floor(exam.timeTakenSeconds / 60)}m {exam.timeTakenSeconds % 60}s</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right font-mono">
                              <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                {exam.score} / {exam.totalQuestions}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                                {exam.correctCount}C · {exam.wrongCount}W
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                exportExamResultToPdf(exam, profile.name);
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-cyan-100 dark:bg-slate-800 dark:hover:bg-cyan-900/60 text-slate-600 hover:text-cyan-600 dark:text-slate-300 transition-colors"
                              title="Download PDF Solution"
                            >
                              <FileDown className="w-4 h-4" />
                            </button>
                            <ArrowRight className="w-4.5 h-4.5 text-slate-400" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 2: ANALYTICS */}
      {/* ===================================================================== */}
      {activeSection === 'analytics' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Performance Analytics &amp; Trends
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Real-time metrics, subject strengths, and score trajectory from your completed mock tests
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Take New Exam</span>
            </button>
          </div>

          {/* Primary 6 Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Total Exams</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5 tabular-nums">
                {stats.totalExams}
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Accuracy</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#00A86B] mt-0.5 tabular-nums">
                {stats.averageAccuracy}%
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Avg Score</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5 tabular-nums">
                {stats.averageScore}
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Total Attempted</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                {stats.totalQuestionsAttempted}
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Total Correct</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                {stats.totalCorrect}
              </div>
            </div>

            <div className="bg-white dark:bg-[#071626] p-3.5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Mistakes</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
                {stats.totalWrong}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white dark:bg-[#071626] p-4 sm:p-5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-3">
                Score Progression Over Tests
              </h3>
              <PerformanceTrendChart data={trendData} />
            </div>

            <div className="bg-white dark:bg-[#071626] p-4 sm:p-5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-3">
                Subject Accuracy Comparison
              </h3>
              <SubjectAccuracyChart subjects={subjectChartData} />
            </div>
          </div>

          {/* Answer Distribution */}
          <div className="bg-white dark:bg-[#071626] p-4 sm:p-5 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-3">
              Overall Answer Accuracy Breakdown
            </h3>
            <AnswerDistributionChart
              correct={stats.totalCorrect}
              wrong={stats.totalWrong}
              skipped={stats.totalSkipped}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 3: EXAM HISTORY */}
      {/* ===================================================================== */}
      {activeSection === 'history' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Header & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Exam History &amp; Review
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Every test session you have taken is saved here. Tap any session to review your answers.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {historyList.length > 0 && onClearHistory && (
                <button
                  type="button"
                  onClick={handleRequestClearHistory}
                  className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear History</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Take Exam</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#071626] border border-cyan-100/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search history by exam title or subject..."
                value={historySearchQuery}
                onChange={(e) => setHistorySearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Difficulty:</span>
              <select
                value={historyFilterDiff}
                onChange={(e) => setHistoryFilterDiff(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <option value="All">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>
          </div>

          {/* History List */}
          {filteredHistory.length === 0 ? (
            <div className="bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100/80 dark:border-slate-800 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto">
                <FileQuestion className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {historyList.length === 0 ? 'No Exam History Yet' : 'No Matching Exam History'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {historyList.length === 0
                  ? 'Complete your first mock test or practice exam to see full performance analytics and question reviews.'
                  : 'Try adjusting your search query or difficulty filter.'}
              </p>
              {historyList.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white font-bold text-xs"
                >
                  Start Your First Exam
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((item) => {
                let badgeClass = 'border-cyan-300 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60';
                if (item.accuracy >= 80) {
                  badgeClass = 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60';
                } else if (item.accuracy < 60) {
                  badgeClass = 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60';
                }

                return (
                  <div
                    key={item.id}
                    onClick={() => onViewResult(item)}
                    className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#071626] border border-cyan-100/80 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 shadow-xs transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg border ${badgeClass}`}>
                          {item.accuracy}% Accuracy
                        </span>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {item.config.difficulty}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          {item.date}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-cyan-600 transition-colors">
                        {item.examTitle}
                      </h3>

                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span>{item.totalQuestions} Questions</span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {Math.floor(item.timeTakenSeconds / 60)}m {item.timeTakenSeconds % 60}s
                        </span>
                        <span>·</span>
                        <span className="truncate max-w-[220px]">
                          {item.config.subjects.join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                      <div className="text-left sm:text-right font-mono">
                        <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                          Score: {item.score} / {item.totalQuestions}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 sm:justify-end">
                          <span className="text-emerald-600 flex items-center gap-0.5 font-bold">
                            <Check className="w-3 h-3" /> {item.correctCount}
                          </span>
                          <span>·</span>
                          <span className="text-rose-600 flex items-center gap-0.5 font-bold">
                            <XCircle className="w-3 h-3" /> {item.wrongCount}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            exportExamResultToPdf(item, profile.name);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/60 text-cyan-800 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                          title="Download or Print PDF Solution Paper"
                        >
                          <FileDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-cyan-500 hover:text-white dark:bg-slate-800 dark:hover:bg-cyan-600 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition-all group-hover:bg-cyan-500 group-hover:text-white cursor-pointer"
                        >
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Portaled Dedicated Leaderboard Modal */}
      {selectedLbExam && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10000] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLbExam(null);
          }}
        >
          <div
            className="bg-white dark:bg-[#071626] border border-cyan-500/30 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col p-4 sm:p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    Official Exam Leaderboard
                  </h3>
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                  {selectedLbExam.title}
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  Window: {new Date(selectedLbExam.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} &rarr; {new Date(selectedLbExam.endTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLbExam(null)}
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-slate-600 dark:text-slate-300 transition-all cursor-pointer border border-slate-200 dark:border-slate-700 shadow-sm"
                aria-label="Close Leaderboard Modal"
                title="Close (Esc)"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2 my-3">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Official Leaderboard Policy:</strong> Ranks are strictly restricted to each candidate's <strong>first attempt</strong> submitted within the live scheduled time window.
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {isLoadingLb ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  Loading official rankings...
                </div>
              ) : lbData.length > 0 ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                      <th className="py-2 px-2.5">Rank</th>
                      <th className="py-2 px-2.5">Candidate</th>
                      <th className="py-2 px-2.5 text-right">Score</th>
                      <th className="py-2 px-2.5 text-right">Accuracy</th>
                      <th className="py-2 px-2.5 text-right">Time Taken</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lbData.map((entry) => (
                      <tr key={entry.candidateName + entry.submittedAt} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-2.5 px-2.5 font-black text-sm">
                          {entry.rank === 1 ? '🥇 1' : entry.rank === 2 ? '🥈 2' : entry.rank === 3 ? '🥉 3' : `#${entry.rank}`}
                        </td>
                        <td className="py-2.5 px-2.5 font-bold text-slate-900 dark:text-white">
                          <div>{entry.candidateName}</div>
                          {entry.badge && (
                            <span className="text-[10px] text-amber-600 font-normal">
                              {entry.badge}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-black font-mono text-[#00A86B] text-sm">
                          {entry.score} / {entry.totalQuestions}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono text-cyan-600 font-bold">
                          {entry.accuracy}%
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono text-slate-500">
                          {Math.floor(entry.timeTakenSeconds / 60)}m {entry.timeTakenSeconds % 60}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-10 text-xs text-slate-400 space-y-1">
                  <p>No first-time attempts recorded during the scheduled window yet.</p>
                  <p className="text-[11px]">Be the first candidate to compete and top this exam's official leaderboard!</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLbExam(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-200 hover:bg-rose-600 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-slate-800 dark:text-slate-200 font-bold text-xs active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                Close (✕)
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
