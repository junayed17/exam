import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ExamConfig, CustomExam, CustomExamLeaderboardEntry, Subject, Topic } from '../types';
import { SubjectSelector } from '../components/SubjectSelector';
import { ExamCountdown } from '../components/ExamCountdown';
import { useAuth } from '../context/AuthContext';
import {
  fetchCustomExamsFromDb,
  fetchCustomExamLeaderboardFromDb,
  fetchCustomExamByIdFromDb,
  fetchSubjectsFromDb,
  fetchTopicsFromDb
} from '../utils/api';
import {
  Clock,
  Play,
  Sparkles,
  AlertCircle,
  Calendar,
  Trophy,
  Flame,
  CheckCircle2,
  X,
  Sliders,
  Check,
  ShieldCheck,
  HelpCircle,
  Users,
  Crown,
  Globe,
  Lock
} from 'lucide-react';

interface CreateExamViewProps {
  onStartExam: (config: ExamConfig, preselectedQuestions?: any[]) => void;
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
  initialCustomExam?: CustomExam | null;
  initialMode?: 'scheduled' | 'custom_builder';
  isAuthenticated?: boolean;
  onPromptLoginForExam?: (exam: CustomExam | null) => void;
  onOpenPricing?: () => void;
  onNavigate?: (tab: string, param?: string) => void;
}

export const CreateExamView: React.FC<CreateExamViewProps> = ({
  onStartExam,
  showToast,
  initialCustomExam,
  initialMode = 'scheduled',
  isAuthenticated = false,
  onPromptLoginForExam,
  onOpenPricing,
  onNavigate
}) => {
  const { user } = useAuth();
  const isPaidStudent = Boolean(
    user?.isPaidStudent ||
    (user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt).getTime() > Date.now()) ||
    user?.role === 'admin' ||
    user?.isSuperAdmin
  );

  const [viewMode, setViewMode] = useState<'scheduled' | 'custom_builder'>(initialMode);

  useEffect(() => {
    if (initialMode) {
      setViewMode(initialMode);
    }
  }, [initialMode]);

  // Scheduled exams state
  const [customExams, setCustomExams] = useState<CustomExam[]>([]);
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'paid_only' | 'free'>('all');

  // Database subjects & topics for custom mock builder
  const [dbSubjects, setDbSubjects] = useState<Subject[]>([]);
  const [dbTopics, setDbTopics] = useState<Topic[]>([]);

  // Dedicated Leaderboard Modal State
  const [leaderboardExam, setLeaderboardExam] = useState<CustomExam | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<CustomExamLeaderboardEntry[]>([]);
  const [isLoadingLb, setIsLoadingLb] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'live' | 'past'>('all');

  // Custom Builder Inputs
  const [questionCountStr, setQuestionCountStr] = useState<string>('20');
  const [timeMinutesStr, setTimeMinutesStr] = useState<string>('20');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Operating System']);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([
    'Process Management',
    'CPU Scheduling',
    'Deadlock',
    'Memory Management',
    'File System'
  ]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const loadExams = async () => {
    setIsLoadingExams(true);
    try {
      const [data, subs, tops] = await Promise.all([
        fetchCustomExamsFromDb(),
        fetchSubjectsFromDb(),
        fetchTopicsFromDb()
      ]);
      if (Array.isArray(data)) {
        setCustomExams(data);
      }
      if (Array.isArray(subs) && subs.length > 0) {
        setDbSubjects(subs);
      }
      if (Array.isArray(tops)) {
        setDbTopics(tops);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingExams(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  // Esc key closes leaderboard modal and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && leaderboardExam) {
        setLeaderboardExam(null);
      }
    };
    if (leaderboardExam) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [leaderboardExam]);

  // If initialCustomExam passed (e.g. from marquee click), open modal or auto-select
  useEffect(() => {
    if (initialCustomExam) {
      setViewMode('scheduled');
    }
  }, [initialCustomExam]);

  const isSingleSubject = selectedSubjects.length === 1;
  const parsedQuestionCount = parseInt(questionCountStr) || 0;
  const parsedTimeMinutes = parseInt(timeMinutesStr) || 0;

  const liveSummaryString = useMemo(() => {
    const qPart = parsedQuestionCount > 0 ? `${parsedQuestionCount} Qs` : 'Qs not set';
    const tPart = parsedTimeMinutes > 0 ? `${parsedTimeMinutes} Mins` : 'Time not set';
    let sPart = '';
    if (selectedSubjects.length === 0) {
      sPart = 'No Subject';
    } else if (selectedSubjects.length === 1) {
      sPart = selectedSubjects[0];
    } else {
      sPart = `${selectedSubjects.length} Subjects`;
    }
    return `${qPart} • ${tPart} • ${sPart}`;
  }, [parsedQuestionCount, parsedTimeMinutes, selectedSubjects]);

  const handleStartCustomBuilder = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!isAuthenticated) {
      if (onPromptLoginForExam) {
        onPromptLoginForExam(null);
      } else {
        showToast('info', 'Please sign in to take this mock exam.');
      }
      return;
    }

    if (selectedSubjects.length === 0) {
      setValidationError('Please select at least one subject to proceed.');
      return;
    }
    if (isSingleSubject && selectedTopics.length === 0) {
      setValidationError('Please select at least one topic for the chosen subject.');
      return;
    }

    const qCount = parseInt(questionCountStr);
    if (isNaN(qCount) || qCount < 1) {
      setValidationError('Please enter a valid number of questions (minimum 1).');
      return;
    }
    if (qCount > 50) {
      setValidationError('Maximum 50 questions are allowed per exam.');
      return;
    }

    const tMins = parseInt(timeMinutesStr);
    if (isNaN(tMins) || tMins < 1) {
      setValidationError('Please enter a valid time limit in minutes (minimum 1 minute).');
      return;
    }
    if (tMins > 60) {
      setValidationError('Maximum 60 minutes are allowed per exam.');
      return;
    }

    const title = isSingleSubject
      ? `${selectedSubjects[0]} Custom Exam`
      : `IT Multi-Subject Assessment (${selectedSubjects.length} Subjects)`;

    const config: ExamConfig = {
      examTitle: title,
      questionCount: qCount,
      timeMinutes: tMins,
      subjects: selectedSubjects,
      topics: isSingleSubject ? selectedTopics : [],
      difficulty: 'Mixed',
      randomQuestions: true,
      randomOptions: true
    };

    onStartExam(config);
  };

  const handleStartScheduledExam = async (exam: CustomExam) => {
    // If not authenticated, prompt login and remember this exam to auto-start after login
    if (!isAuthenticated) {
      if (onPromptLoginForExam) {
        onPromptLoginForExam(exam);
      } else {
        showToast('info', 'Please sign in to participate in this exam.');
      }
      return;
    }

    if ((exam.accessType === 'paid_only' || exam.isPaidOnly) && !isPaidStudent) {
      showToast('warning', 'This scheduled exam is exclusively reserved for Paid Students. Please activate your subscription or purchase an offer to access.');
      if (onOpenPricing) onOpenPricing();
      return;
    }

    const now = Date.now();
    const start = new Date(exam.startTime).getTime();
    const end = new Date(exam.endTime).getTime();
    const isLive = now >= start && now <= end;
    const isPast = now > end;

    // Load persisted fixed questions so EVERY candidate gets the exact same questions!
    let examQuestions = exam.questions;
    if (!examQuestions || examQuestions.length === 0) {
      try {
        const fullExam = await fetchCustomExamByIdFromDb(exam.id);
        if (fullExam && Array.isArray(fullExam.questions) && fullExam.questions.length > 0) {
          examQuestions = fullExam.questions;
        }
      } catch (err) {
        console.warn('Could not load full exam questions:', err);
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

    if (isLive) {
      showToast('info', 'Entering Live Scheduled Exam! Your first attempt score qualifies for the official leaderboard.');
    } else if (isPast) {
      showToast('info', 'Starting Archived Exam Practice! All questions & solutions are active for practice.');
    }

    onStartExam(config, examQuestions);
  };

  const handleOpenLeaderboard = async (exam: CustomExam) => {
    setLeaderboardExam(exam);
    setIsLoadingLb(true);
    try {
      const data = await fetchCustomExamLeaderboardFromDb(exam.id);
      setLeaderboardData(data);
    } catch {
      setLeaderboardData([]);
    } finally {
      setIsLoadingLb(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#0A2540] to-cyan-950 p-6 sm:p-8 text-white border border-cyan-800/40 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold">
            <Trophy className="w-3.5 h-3.5" />
            <span>Competitive Model Tests &amp; Practice</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Custom Exams &amp; Scheduled Live Competitions
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Take official scheduled mock exams with competitive leaderboards (first attempt during live schedule counts!), practice past exams anytime, or assemble custom tests from the database.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setViewMode('scheduled')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === 'scheduled'
                ? 'bg-[#00C0F0] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Scheduled &amp; Past Exams ({customExams.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('custom_builder')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === 'custom_builder'
                ? 'bg-[#00A86B] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Create Custom Practice Mock</span>
          </button>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('leaderboard-custom')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-300 dark:border-amber-800 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>All Contest Leaderboards &rarr;</span>
          </button>
        )}
      </div>

      {/* Mode 1: Scheduled & Past Exams */}
      {viewMode === 'scheduled' && (
        <div className="space-y-6">
          {isLoadingExams ? (
            <div className="text-center py-12 text-xs text-slate-400">
              Loading scheduled custom exams from MongoDB Atlas...
            </div>
          ) : customExams.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-[#071626] rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                No Scheduled Exams Found
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No custom exams have been published yet. You can build your own custom practice mock or ask an administrator to schedule one.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('custom_builder')}
                className="px-4 py-2 rounded-xl bg-cyan-600 text-white font-bold text-xs"
              >
                Build Custom Practice Mock
              </button>
            </div>
          ) : (() => {
            const nowMs = Date.now();
            const paidCount = customExams.filter((e) => e.accessType === 'paid_only' || e.isPaidOnly).length;
            const freeCount = customExams.filter((e) => e.accessType !== 'paid_only' && !e.isPaidOnly).length;

            const liveCount = customExams.filter((e) => {
              const s = new Date(e.startTime).getTime();
              const en = new Date(e.endTime).getTime();
              return nowMs >= s && nowMs <= en;
            }).length;

            const upcomingCount = customExams.filter((e) => {
              const s = new Date(e.startTime).getTime();
              return nowMs < s;
            }).length;

            const pastCount = customExams.filter((e) => {
              const en = new Date(e.endTime).getTime();
              return nowMs > en;
            }).length;

            const filteredExams = customExams.filter((e) => {
              const isPaid = e.accessType === 'paid_only' || e.isPaidOnly;
              if (categoryFilter === 'paid_only' && !isPaid) return false;
              if (categoryFilter === 'free' && isPaid) return false;

              const s = new Date(e.startTime).getTime();
              const en = new Date(e.endTime).getTime();
              if (statusFilter === 'live') return (nowMs >= s && nowMs <= en) || e.status === 'live';
              if (statusFilter === 'upcoming') return nowMs < s || e.status === 'upcoming';
              if (statusFilter === 'past') return nowMs > en || e.status === 'completed';
              return true;
            });

            return (
              <div className="space-y-4">
                {/* Paid vs Free Student Status Notification Banner */}
                {isPaidStudent ? (
                  <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/15 via-purple-500/15 to-indigo-500/15 border-2 border-amber-300 dark:border-amber-600/60 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center shadow-md shrink-0">
                        <Crown className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                            Paid Student Scheduled Exams Active
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-900">
                            PRO PASS
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          You have full access to official candidate-only scheduled exams created specifically for Paid Students.
                        </p>
                      </div>
                    </div>
                    {paidCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setCategoryFilter(categoryFilter === 'paid_only' ? 'all' : 'paid_only')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap self-start sm:self-auto ${
                          categoryFilter === 'paid_only'
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-sm'
                        }`}
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>{categoryFilter === 'paid_only' ? 'Show All Exams' : `Paid Only Exams (${paidCount})`}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-[#0A2540] to-cyan-950 border border-cyan-800/40 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                          <span>Free Student Custom Mock Exams</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                            FREE
                          </span>
                        </h3>
                        <p className="text-xs text-slate-300 mt-0.5">
                          You are viewing free public exams and open contests. Paid Student scheduled exams are reserved exclusively for Pro members.
                        </p>
                      </div>
                    </div>
                    {onOpenPricing && (
                      <button
                        type="button"
                        onClick={onOpenPricing}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 cursor-pointer transition-all self-start sm:self-auto shrink-0"
                      >
                        <Crown className="w-3.5 h-3.5 text-slate-900" />
                        <span>View Subscription Offers</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Filter Toolbar: Category (if paid student) & Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Category Filter for Paid Students */}
                  {isPaidStudent && (
                    <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('all')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          categoryFilter === 'all'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                      >
                        All ({customExams.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('paid_only')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          categoryFilter === 'paid_only'
                            ? 'bg-amber-500 text-slate-950 shadow-xs'
                            : 'text-amber-700 dark:text-amber-400 hover:text-amber-600'
                        }`}
                      >
                        <Crown className="w-3 h-3" />
                        <span>Paid Students ({paidCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('free')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          categoryFilter === 'free'
                            ? 'bg-cyan-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600'
                        }`}
                      >
                        <Globe className="w-3 h-3" />
                        <span>Free Contests ({freeCount})</span>
                      </button>
                    </div>
                  )}

                  {/* Status Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        statusFilter === 'all'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      All Status
                    </button>

                    <button
                      type="button"
                      onClick={() => setStatusFilter('upcoming')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        statusFilter === 'upcoming'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40 hover:bg-amber-100'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Upcoming ({upcomingCount})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStatusFilter('live')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        statusFilter === 'live'
                          ? 'bg-rose-500 text-white shadow-xs animate-pulse'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40 hover:bg-rose-100'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      <span>Live ({liveCount})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStatusFilter('past')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        statusFilter === 'past'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40 hover:bg-emerald-100'
                      }`}
                    >
                      Past ({pastCount})
                    </button>
                  </div>
                </div>

                {upcomingCount === 0 && pastCount > 0 && (() => {
                  const latestPastExam = [...customExams]
                    .filter((e) => new Date(e.endTime).getTime() < nowMs)
                    .sort((a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime())[0];
                  return (
                    <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-950/70 via-[#071626] to-cyan-950/60 border-2 border-emerald-500/40 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-400">
                          <Sparkles className="w-5 h-5 animate-spin" style={{ animationDuration: '8s' }} />
                        </div>
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[11px] border border-emerald-400/30">
                            <span>📌 No Upcoming Exams • Practice Mode Active</span>
                          </div>
                          <div className="text-sm sm:text-base font-black text-white">
                            No Upcoming Scheduled Tests Right Now
                          </div>
                          {latestPastExam && (
                            <div className="text-xs text-slate-300 leading-relaxed">
                              Latest concluded exam:{' '}
                              <strong className="text-emerald-300 font-bold">"{latestPastExam.title}"</strong>{' '}
                              (Held on: {new Date(latestPastExam.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}) — Open for unlimited practice with full answers and explanations!
                            </div>
                          )}
                        </div>
                      </div>
                      {latestPastExam && (
                        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartScheduledExam(latestPastExam)}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-emerald-500/20 cursor-pointer transition-all"
                          >
                            <Play className="w-4 h-4 fill-white" />
                            <span>Practice Latest Exam</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatusFilter('past')}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer transition-all"
                          >
                            Browse All Past Exams
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {filteredExams.length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-[#071626] rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-2">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      No exams matching the selected filter ({statusFilter}).
                    </p>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className="text-xs text-cyan-600 dark:text-cyan-400 font-bold hover:underline cursor-pointer"
                    >
                      Show All Exams
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredExams.map((exam) => {
                      const now = Date.now();
                      const start = new Date(exam.startTime).getTime();
                      const end = new Date(exam.endTime).getTime();
                      const isLive = now >= start && now <= end;
                      const isUpcoming = now < start;
                      const isPast = now > end;

                      return (
                        <div
                          key={exam.id}
                          className={`rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col justify-between transition-all ${
                            isLive
                              ? 'bg-gradient-to-b from-rose-50/40 via-white to-white dark:from-rose-950/20 dark:via-[#071626] dark:to-[#071626] border-rose-300 dark:border-rose-900/60 shadow-rose-500/5'
                              : isUpcoming
                              ? 'bg-gradient-to-b from-amber-50/20 via-white to-white dark:from-amber-950/20 dark:via-[#071626] dark:to-[#071626] border-amber-300/80 dark:border-amber-900/60 shadow-amber-500/5'
                              : 'bg-white dark:bg-[#071626] border-slate-200/80 dark:border-slate-800'
                          }`}
                        >
                          <div className="space-y-3">
                            {/* Big Prominent Live Banner */}
                            {isLive && (
                              <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white shadow-xl shadow-rose-500/30 border-2 border-rose-300 flex items-center justify-between gap-3 animate-pulse">
                                <div className="flex items-center gap-3">
                                  <span className="relative flex h-3.5 w-3.5 shrink-0">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80"></span>
                                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-white"></span>
                                  </span>
                                  <div>
                                    <div className="text-xs sm:text-sm font-black tracking-wider uppercase">
                                      🔴 LIVE COMPETITION IN PROGRESS
                                    </div>
                                    <div className="text-[11px] text-rose-100 font-medium">
                                      This official exam is live now! First attempt qualifies for rank.
                                    </div>
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-black/40 border border-white/25 shrink-0">
                                  LIVE NOW
                                </span>
                              </div>
                            )}

                            {/* Paid Student Exclusive Pill */}
                            {(exam.accessType === 'paid_only' || exam.isPaidOnly) && (
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs">
                                <Crown className="w-3.5 h-3.5" />
                                <span>Paid Student Exclusive</span>
                              </div>
                            )}

                            {/* Status Header for Upcoming & Past */}
                            <div className="flex items-center justify-between gap-2">
                              {isUpcoming && (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white flex items-center gap-1 shadow-sm shadow-amber-500/20">
                                  <Clock className="w-3 h-3 animate-spin" style={{ animationDuration: '8s' }} />
                                  UPCOMING EXAM
                                </span>
                              )}
                              {isPast && (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-700 text-white flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  EXAM CONCLUDED (PRACTICE ACTIVE)
                                </span>
                              )}
                              {!isLive && (
                                <span className="text-[11px] font-bold font-mono text-cyan-600 dark:text-cyan-400">
                                  {exam.questionCount} Qs • {exam.timeMinutes}m
                                </span>
                              )}
                            </div>

                            {/* Title & Desc */}
                            <div>
                              <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                                {exam.title}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                {exam.description}
                              </p>
                            </div>

                            {/* Concluded Exam Details: Explicitly says exam has finished and when it took place */}
                            {isPast && (
                              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-2 shadow-xs">
                                <div className="text-xs text-emerald-950 dark:text-emerald-200 font-bold flex items-center gap-1.5">
                                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>Exam Concluded (Open for Unlimited Practice)</span>
                                </div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium space-y-1">
                                  <div>
                                    📅 <strong>Held On:</strong>{' '}
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {new Date(exam.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                                    </span>{' '}
                                    ({new Date(exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(exam.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                                  </div>
                                  <div className="text-emerald-700 dark:text-emerald-400 font-medium pt-0.5 border-t border-emerald-200/50 dark:border-emerald-900/50">
                                    ✓ The live leaderboard window has ended. You can practice all questions anytime with explanations!
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Live Countdown for Upcoming or Live Competition */}
                            {(isUpcoming || isLive) && (
                              <div className="pt-1">
                                <ExamCountdown
                                  startTime={exam.startTime}
                                  endTime={exam.endTime}
                                  onStatusChange={loadExams}
                                />
                              </div>
                            )}

                            {/* Subjects */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {exam.subjects.map((s, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>

                            {/* Schedule info for active/upcoming */}
                            {!isPast && (
                              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 space-y-1 font-mono">
                                <div>⏰ Start: {new Date(exam.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}</div>
                                <div>🏁 End: {new Date(exam.endTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}</div>
                                {isLive && (
                                  <div className="text-rose-600 dark:text-rose-400 font-sans font-bold pt-0.5">
                                    ⚡ First attempt counts for live official leaderboard rank!
                                  </div>
                                )}
                                {isUpcoming && (
                                  <div className="text-amber-600 dark:text-amber-400 font-sans font-bold pt-0.5 flex items-center gap-1">
                                    <span>🔒 Registered test unlocks at scheduled start time.</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2 mt-3">
                            {isLive && (
                              <button
                                type="button"
                                onClick={() => handleStartScheduledExam(exam)}
                                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:brightness-105 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-rose-500/20 transition-all cursor-pointer"
                              >
                                <Play className="w-4 h-4 fill-white" />
                                <span>Enter Official Live Exam</span>
                              </button>
                            )}

                            {isPast && (
                              <button
                                type="button"
                                onClick={() => handleStartScheduledExam(exam)}
                                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-105 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                              >
                                <Play className="w-4 h-4 fill-white" />
                                <span>Practice Test (Take Anytime)</span>
                              </button>
                            )}

                            {isUpcoming && (
                              <div className="w-full py-2.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-2">
                                <Clock className="w-3.5 h-3.5 animate-spin text-amber-500" style={{ animationDuration: '6s' }} />
                                <span>Upcoming Exam • Unlocks at Start Time</span>
                              </div>
                            )}

                            {/* View Leaderboard button */}
                            <button
                              type="button"
                              onClick={() => handleOpenLeaderboard(exam)}
                              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-105 active:scale-95 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-amber-500/20"
                            >
                              <Trophy className="w-4 h-4 text-slate-950 fill-current shrink-0" />
                              <span>🏆 View Contest Leaderboard &amp; Rankings</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Mode 2: Custom Practice Builder */}
      {viewMode === 'custom_builder' && (
        <form onSubmit={handleStartCustomBuilder} className="space-y-6">
          <div className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Sliders className="w-5 h-5 text-[#00A86B]" />
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Build Custom On-Demand Mock Test
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select your desired IT subjects, topics, question limit and time
                </p>
              </div>
            </div>

            {/* Subject Selector Component */}
            <SubjectSelector
              selectedSubjects={selectedSubjects}
              onSubjectsChange={setSelectedSubjects}
              selectedTopics={selectedTopics}
              onTopicsChange={setSelectedTopics}
              availableSubjects={dbSubjects.length > 0 ? dbSubjects : undefined}
              availableTopics={dbTopics.length > 0 ? dbTopics : undefined}
            />

            {/* Parameters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Number of Questions (1 - 50)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={questionCountStr}
                    onChange={(e) => setQuestionCountStr(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-sm"
                  />
                  <div className="flex gap-1.5 shrink-0">
                    {[10, 20, 30].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setQuestionCountStr(String(num))}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Duration (Minutes, 1 - 60)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={timeMinutesStr}
                    onChange={(e) => setTimeMinutesStr(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-sm"
                  />
                  <div className="flex gap-1.5 shrink-0">
                    {[15, 20, 30].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setTimeMinutesStr(String(num))}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
                      >
                        {num}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Summary & Start Button */}
            {validationError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                Summary: <strong className="text-slate-800 dark:text-slate-200">{liveSummaryString}</strong>
              </div>

              <button
                type="submit"
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-105 active:scale-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Practice Mock</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Dedicated Leaderboard Modal - Portaled to document.body */}
      {leaderboardExam && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3.5 sm:p-4 animate-fadeIn"
          onClick={() => setLeaderboardExam(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100 dark:border-slate-800 max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] flex flex-col relative z-[10000]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    Official Exam Leaderboard
                  </h3>
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                  {leaderboardExam.title}
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  Window: {new Date(leaderboardExam.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} &rarr; {new Date(leaderboardExam.endTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>

              {/* High-visibility circular close button */}
              <button
                type="button"
                onClick={() => setLeaderboardExam(null)}
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-slate-600 dark:text-slate-300 transition-all cursor-pointer border border-slate-200 dark:border-slate-700 shadow-sm"
                aria-label="Close Leaderboard Modal"
                title="Close (Esc)"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* Official Rule Notice */}
            <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Official Leaderboard Policy:</strong> Ranks are strictly restricted to each candidate's <strong>first attempt</strong> submitted within the live scheduled time window. Any subsequent retake or late practice test is excluded to guarantee fair competition!
              </span>
            </div>

            {/* Leaderboard Table */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {isLoadingLb ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  Loading official rankings...
                </div>
              ) : leaderboardData.length > 0 ? (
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
                    {leaderboardData.map((entry) => (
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

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    const exId = leaderboardExam?.id;
                    setLeaderboardExam(null);
                    onNavigate('leaderboard-custom', exId);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Open Full Standings Page &rarr;</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setLeaderboardExam(null)}
                className="px-6 py-2 rounded-xl bg-slate-200 hover:bg-rose-600 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-slate-800 dark:text-slate-200 font-bold text-xs active:scale-95 transition-all cursor-pointer shadow-xs ml-auto"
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
