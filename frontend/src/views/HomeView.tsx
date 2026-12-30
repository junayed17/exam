import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const zeroPad = (n: number | string, len = 2) => String(n).padStart(len, '0');

interface CountdownRendererProps {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
}

const CountdownTimer: React.FC<{
  date: number | Date;
  renderer: (props: CountdownRendererProps) => React.ReactNode;
}> = ({ date, renderer }) => {
  const target = useMemo(() => new Date(date).getTime(), [date]);
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, target - Date.now()));

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, target - Date.now());
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
  const completed = timeLeft <= 0;

  return <>{renderer({ days, hours, minutes, seconds, completed })}</>;
};

// Smooth 60fps CountUp component with IntersectionObserver: starts rising from 0 only when in view
const CountUpRise: React.FC<{
  end: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  separator?: boolean;
}> = ({ end, duration = 2000, decimals = 0, suffix = '', prefix = '', separator = false }) => {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setHasStarted(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasStarted) return;
    let startTimestamp: number | null = null;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // smooth easeOutExpo
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = ease * end;
      setVal(current);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setVal(end);
      }
    };

    const animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [hasStarted, end, duration]);

  const formatted = decimals > 0
    ? val.toFixed(decimals)
    : separator
      ? Math.floor(val).toLocaleString()
      : Math.floor(val).toString();

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
import {
  Trophy,
  Target,
  Zap,
  BookOpen,
  Cpu,
  Network,
  Database,
  Binary,
  Code,
  HardDrive,
  ShieldCheck,
  Globe,
  Users,
  CheckCircle2,
  ArrowRight,
  Clock,
  Sparkles,
  ChevronDown,
  Check,
  HelpCircle,
  GraduationCap,
  TrendingUp,
  BarChart3,
  Award,
  Layers,
  ArrowUpRight,
  Flame,
  Radio,
  Timer,
  Crown,
  Briefcase
} from 'lucide-react';
import { CustomExam, Subject, StreakChampion } from '../types';
import { fetchCustomExamsFromDb, getDbStatus, fetchSubjectsFromDb, fetchStreakChampionFromDb } from '../utils/api';

interface HomeViewProps {
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onNavigate: (tab: string, param?: string) => void;
  onStartExamPrompt: (exam?: CustomExam | null) => void;
}

// Custom Countdown Renderer for the Hero Banner
const heroCountdownRenderer = ({
  days,
  hours,
  minutes,
  seconds,
  completed,
}: {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
}) => {
  if (completed) {
    return (
      <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold text-xs border border-emerald-500/40">
        Active window in progress
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 font-mono">
      {days > 0 && (
        <div className="flex flex-col items-center">
          <span className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 dark:bg-black/90 text-cyan-400 font-black text-xs sm:text-sm border border-cyan-500/30 shadow-inner">
            {zeroPad(days)}d
          </span>
          <span className="text-[9px] uppercase tracking-wider text-slate-400 mt-0.5">Days</span>
        </div>
      )}
      <div className="flex flex-col items-center">
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 dark:bg-black/90 text-cyan-400 font-black text-xs sm:text-sm border border-cyan-500/30 shadow-inner">
          {zeroPad(hours)}
        </span>
        <span className="text-[9px] uppercase tracking-wider text-slate-400 mt-0.5">Hours</span>
      </div>
      <span className="text-cyan-500 font-black text-xs sm:text-sm -mt-3">:</span>
      <div className="flex flex-col items-center">
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 dark:bg-black/90 text-cyan-400 font-black text-xs sm:text-sm border border-cyan-500/30 shadow-inner">
          {zeroPad(minutes)}
        </span>
        <span className="text-[9px] uppercase tracking-wider text-slate-400 mt-0.5">Mins</span>
      </div>
      <span className="text-cyan-500 font-black text-xs sm:text-sm -mt-3">:</span>
      <div className="flex flex-col items-center">
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 dark:bg-black/90 text-emerald-400 font-black text-xs sm:text-sm border border-emerald-500/30 shadow-inner">
          {zeroPad(seconds)}
        </span>
        <span className="text-[9px] uppercase tracking-wider text-slate-400 mt-0.5">Secs</span>
      </div>
    </div>
  );
};

// Compact countdown renderer for cards
const cardCountdownRenderer = ({
  hours,
  minutes,
  seconds,
  completed,
}: {
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
}) => {
  if (completed) {
    return <span className="text-[10px] text-emerald-500 font-bold">Now Open</span>;
  }
  return (
    <span className="text-[11px] font-mono font-bold text-amber-500 dark:text-amber-400 flex items-center gap-1">
      <Clock className="w-3 h-3 text-amber-500 animate-pulse" />
      <span>
        {zeroPad(hours)}h {zeroPad(minutes)}m {zeroPad(seconds)}s
      </span>
    </span>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenLogin,
  onOpenSignup,
  onNavigate,
  onStartExamPrompt,
}) => {
  // Live Scheduled Exams preview
  const [scheduledExams, setScheduledExams] = useState<CustomExam[]>([]);
  const [isLoadingExams, setIsLoadingExams] = useState<boolean>(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [streakChampion, setStreakChampion] = useState<StreakChampion | null>(null);

  // Live Database stats directly from MongoDB Atlas
  const [liveDbStats, setLiveDbStats] = useState<{
    questionsCount: number;
    subjectsCount: number;
    negativeMarking: number;
    usersCount: number;
  }>({
    questionsCount: 141,
    subjectsCount: 9,
    negativeMarking: 0.25,
    usersCount: 18,
  });

  // Interactive Question Card state for instant engagement
  const [selectedDemoAnswer, setSelectedDemoAnswer] = useState<string | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState<boolean>(false);

  // FAQ Accordion state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingExams(true);
    Promise.all([
      fetchCustomExamsFromDb(),
      getDbStatus().catch(() => null),
      fetchSubjectsFromDb().catch(() => []),
      fetchStreakChampionFromDb().catch(() => null),
    ])
      .then(([examsData, statusRes, subsData, champData]) => {
        if (!isMounted) return;
        if (Array.isArray(examsData)) {
          setScheduledExams(examsData);
        }
        if (Array.isArray(subsData)) {
          setSubjects(subsData);
        }
        if (champData) {
          setStreakChampion(champData);
        }
        const qCount = statusRes?.stats?.questionsCount || 141;
        const uCount = statusRes?.stats?.usersCount || 18;
        const sCount = (statusRes?.stats as any)?.subjectsCount || (Array.isArray(subsData) ? subsData.length : 9);
        const activeNeg =
          Array.isArray(examsData) && examsData.length > 0 && typeof examsData[0].negativeMarking === 'number'
            ? examsData[0].negativeMarking
            : 0.25;

        setLiveDbStats({
          questionsCount: qCount,
          subjectsCount: sCount,
          negativeMarking: activeNeg,
          usersCount: uCount,
        });
      })
      .finally(() => {
        if (isMounted) setIsLoadingExams(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Demo interactive question details
  const demoQuestion = {
    subject: 'Computer Network',
    topic: 'IP Addressing & Subnetting',
    text: 'How many usable host IP addresses are available in a subnet with a /27 prefix?',
    options: ['32', '30', '62', '14'],
    correct: '30',
    explanation:
      'A /27 subnet mask leaves 32 - 27 = 5 host bits. Total IP addresses = 2^5 = 32. Deducting the network address and broadcast address yields 32 - 2 = 30 usable host IP addresses.',
    source: 'Combined 8 Banks IT Officer 2023',
  };

  const handleSelectDemoOption = (option: string) => {
    setSelectedDemoAnswer(option);
    setIsAnswerRevealed(true);
  };

  // Find nearest featured scheduled exam for the live countdown widget strictly from database records
  const featuredCountdown = useMemo(() => {
    if (!scheduledExams || scheduledExams.length === 0) return null;
    const now = Date.now();

    // 1. Look for a currently live exam in DB
    const liveExam = scheduledExams.find((e) => {
      const s = new Date(e.startTime).getTime();
      const end = new Date(e.endTime).getTime();
      return (now >= s && now <= end) || e.status === 'live';
    });
    if (liveExam) {
      return {
        exam: liveExam,
        mode: 'live' as const,
        targetTime: new Date(liveExam.endTime).getTime(),
        title: liveExam.title,
      };
    }

    // 2. Look for upcoming exam in DB
    const upcoming = scheduledExams
      .filter((e) => new Date(e.startTime).getTime() > now)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())[0];
    if (upcoming) {
      return {
        exam: upcoming,
        mode: 'upcoming' as const,
        targetTime: new Date(upcoming.startTime).getTime(),
        title: upcoming.title,
      };
    }

    // 3. Fallback to first real exam in DB
    const first = scheduledExams[0];
    return {
      exam: first,
      mode: (first.status === 'live' ? 'live' : 'upcoming') as 'live' | 'upcoming',
      targetTime: new Date(first.endTime || first.startTime).getTime(),
      title: first.title,
    };
  }, [scheduledExams]);

  const faqs = [
    {
      q: 'Is IT Prep BD completely free to use?',
      a: 'Yes, 100% free! All custom mock exams, scheduled competitive contests, detailed answer sheets, and leaderboard features are openly accessible to all candidates preparing for job exams in Bangladesh.',
    },
    {
      q: 'Are the questions authentic and updated for recent exams?',
      a: 'Absolutely. The question pool is continuously updated with past questions and models from Bangladesh Bank AD (ICT), Senior Officer (IT), Combined 8 Banks IT, BPSC Assistant Programmer, and ministry recruitment tests.',
    },
    {
      q: 'How does negative marking work in the mock tests?',
      a: 'Just like the actual examination hall, each correct answer earns +1 mark, and each wrong answer deducts 0.25 marks. Skipped questions carry 0 penalty. Your net score and accuracy percentage are calculated automatically.',
    },
    {
      q: 'How are scheduled exam leaderboards ranked?',
      a: 'Rankings are determined by your total score on your first official attempt during the scheduled contest window. In case of ties, the candidate who completed the test in less time is ranked higher.',
    },
    {
      q: 'Can I practice single subjects or specific topics only?',
      a: 'Yes! Using our Custom Exam Builder, you can pick any single subject (e.g., DBMS or Operating System) and select specific sub-topics like Normalization or CPU Scheduling to target your weak areas.',
    },
  ];

  const targetRecruitmentBadges = [
    'Bangladesh Bank Senior Officer (IT)',
    'Bangladesh Bank Assistant Director (ICT)',
    'Combined 8 Banks Senior Officer (IT)',
    'BPSC Assistant Programmer',
    'Sonali, Janata & Agrani IT Officer',
    'Ministry & Autonomous Body ICT Officer',
  ];

  return (
    <div className="w-full space-y-14 sm:space-y-20 pb-16">
      {/* =================================================================== */}
      {/* 1. HERO SECTION WITH MOTION ANIMATIONS */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden pt-6 sm:pt-10 pb-10 sm:pb-16">
        {/* Glow & Backdrop decorative effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-cyan-400/10 via-emerald-400/5 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8 sm:space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headlines & Call to Action with Motion */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200/90 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 text-xs sm:text-sm font-black shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-[#00A86B]" />
                <span>Bangladesh's #1 Dedicated IT Recruitment Mock Platform</span>
              </motion.div>

              {/* Main Headline */}
              <motion.h1
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-3xl sm:text-5xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15]"
              >
                Master Bangladesh Bank &amp; Government{' '}
                <span className="bg-gradient-to-r from-[#00C0F0] to-[#00A86B] bg-clip-text text-transparent">
                  IT Recruitment Exams
                </span>
              </motion.h1>

              {/* Sub-headline */}
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
              >
                Take authentic mock tests with real examination conditions—realistic countdown timers, strict 0.25 negative marking, scheduled nationwide competitions, and instant rank analytics.
              </motion.p>

              {/* Primary Call-to-Actions */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-2"
              >
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenSignup}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:opacity-95 text-white font-black text-sm sm:text-base shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <Sparkles className="w-5 h-5 text-white" />
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 text-slate-800 dark:text-slate-200 font-bold text-sm sm:text-base shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <BookOpen className="w-4.5 h-4.5 text-[#00A86B]" />
                  <span>Browse Mock Exams</span>
                </motion.button>
              </motion.div>

              {/* Target Job Roles Pills */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2.5">
                  Targeted Recruitment Syllabi Included:
                </p>
                <div className="flex flex-wrap justify-center lg:justify-start gap-1.5 sm:gap-2">
                  {targetRecruitmentBadges.map((badge, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 text-[11px] font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-750"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Right Column: Live Interactive Demo Question Widget with Motion */}
            <motion.div
              initial={{ opacity: 0, x: 25 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
              className="lg:col-span-5"
            >
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-cyan-500 to-emerald-500 opacity-20 blur-xl"></div>
                <div className="relative rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100 dark:border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-xs font-black uppercase tracking-wider text-[#00A86B]">
                        Live Interactive Question
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                      Sample Q1
                    </span>
                  </div>

                  {/* Subject and tags */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 font-bold border border-cyan-200/70 dark:border-cyan-800">
                      {demoQuestion.subject}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 text-[11px]">
                      {demoQuestion.topic}
                    </span>
                  </div>

                  {/* Question Prompt */}
                  <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                    {demoQuestion.text}
                  </p>

                  {/* Options */}
                  <div className="space-y-2 pt-1">
                    {demoQuestion.options.map((opt, i) => {
                      const letter = String.fromCharCode(65 + i);
                      const isSelected = selectedDemoAnswer === opt;
                      const isCorrect = opt === demoQuestion.correct;
                      let btnStyle =
                        'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-cyan-400';

                      if (isAnswerRevealed) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                        }
                      }

                      return (
                        <motion.button
                          key={opt}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => handleSelectDemoOption(opt)}
                          className={`w-full p-2.5 sm:p-3 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {letter}
                            </span>
                            <span>{opt}</span>
                          </div>
                          {isAnswerRevealed && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Explanation box on click with AnimatePresence */}
                  <AnimatePresence>
                    {isAnswerRevealed ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="p-3 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200/80 dark:border-cyan-800/80 text-xs space-y-1.5 overflow-hidden"
                      >
                        <div className="font-bold text-cyan-900 dark:text-cyan-200 flex items-center justify-between">
                          <span>Answer Explanation:</span>
                          <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-mono">
                            {demoQuestion.source}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">
                          {demoQuestion.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={onOpenSignup}
                          className="w-full mt-2 py-2 rounded-lg bg-[#00A86B] text-white font-bold text-xs hover:bg-emerald-600 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Start Complete 20-Question Exam</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ) : (
                      <div className="text-center pt-1">
                        <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                          👆 Click an option above to test your knowledge instantly!
                        </p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. LIVE SCHEDULED CONTEST COUNTDOWN BANNER (REACT-COUNTDOWN) */}
      {/* =================================================================== */}
      {featuredCountdown && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="rounded-3xl bg-gradient-to-r from-[#071626] via-slate-900 to-[#0a233a] border border-cyan-500/30 p-5 sm:p-7 shadow-xl relative overflow-hidden"
          >
            {/* Subtle background glow */}
            <div className="absolute top-0 right-0 w-80 h-full bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col md:flex-row items-center justify-between gap-5 relative z-10">
              {/* Left Info: Status & Title */}
              <div className="space-y-2 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-2">
                  {featuredCountdown.mode === 'live' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-600 text-white text-xs font-black animate-pulse shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-white"></span>
                      LIVE NOW · CLOSES IN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/40">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      UPCOMING COMPETITION COUNTDOWN
                    </span>
                  )}
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    Synchronized Nationwide Test
                  </span>
                </div>

                <h3 className="text-base sm:text-lg md:text-xl font-black text-white leading-snug">
                  {featuredCountdown.title}
                </h3>
                <p className="text-xs text-slate-300 max-w-xl">
                  {featuredCountdown.exam?.description || 'All candidates receive the exact same questions under standardized time limits and negative marking.'}
                </p>
              </div>

              {/* Right: Live Countdown Component */}
              <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0">
                <div className="p-2 sm:p-3 rounded-2xl bg-black/40 border border-slate-700/80 backdrop-blur-md shadow-inner">
                  <CountdownTimer
                    date={featuredCountdown.targetTime}
                    renderer={heroCountdownRenderer}
                  />
                </div>

                {featuredCountdown.exam && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => onNavigate('leaderboard-custom', featuredCountdown.exam.id)}
                    className="w-full sm:w-auto px-4 py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>View Leaderboard</span>
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => {
                    if (featuredCountdown.exam) {
                      onStartExamPrompt(featuredCountdown.exam);
                    } else {
                      onNavigate('create');
                    }
                  }}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white font-black text-xs sm:text-sm shadow-md shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <span>{featuredCountdown.mode === 'live' ? 'Join Live Exam' : 'Enter Exam Room'}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* =================================================================== */}
      {/* 3. STATS WITH ANIMATED COUNTERS */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#071626] to-slate-900 text-white p-6 sm:p-8 border border-slate-800 shadow-xl"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-800">
            <div className="pt-4 md:pt-0">
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#00C0F0]">
                <CountUpRise end={liveDbStats.questionsCount} duration={2000} separator suffix="+" />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-300 mt-1">
                Authentic IT Questions
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Real questions in MongoDB Atlas
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#00A86B]">
                <CountUpRise end={liveDbStats.subjectsCount} duration={1800} suffix="+" />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-300 mt-1">
                Core IT Disciplines
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                OS, Networks, DBMS, DSA &amp; more
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-3xl sm:text-4xl font-black font-mono text-amber-400">
                <CountUpRise end={liveDbStats.negativeMarking} duration={1800} decimals={2} />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-300 mt-1">
                Realistic Negative Marking
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Live Scheduled Contest Rule
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-3xl sm:text-4xl font-black font-mono text-emerald-400">
                <CountUpRise end={liveDbStats.usersCount} duration={2000} suffix="+" />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-300 mt-1">
                Registered Candidates
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Real aspirants in database
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* =================================================================== */}
      {/* 3.5. ALL-TIME STREAK CHAMPION SPOTLIGHT & REWARDS GUIDE */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl bg-gradient-to-br from-[#0c2238] via-slate-900 to-[#1e1505] border-2 border-amber-500/40 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden"
        >
          {/* Background flame glow ambient effect */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
            {/* Left Column: Champion Profile Details */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5 w-full lg:w-auto">
              {/* Avatar with Animated Flame Ring */}
              <div className="relative shrink-0 p-1 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-400 shadow-lg shadow-orange-500/30">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#0A2540] to-slate-900 text-amber-400 font-black text-2xl sm:text-3xl flex items-center justify-center shadow-inner">
                  {streakChampion?.name ? streakChampion.name.charAt(0).toUpperCase() : '⚡'}
                </div>
                <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-1.5 rounded-full shadow-md border-2 border-slate-900 animate-pulse">
                  <Flame className="w-4 h-4 fill-white" />
                </div>
              </div>

              {/* Champion Info */}
              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[11px] font-black uppercase tracking-wider">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>All-Time Platform Streak Champion</span>
                </div>

                {streakChampion && streakChampion.maxStreak > 0 ? (
                  <>
                    <h3 className="text-xl sm:text-2xl font-black text-white flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <span>{streakChampion.name}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs">
                        {streakChampion.badge || '🔥 10-Day Streak Master'}
                      </span>
                    </h3>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs sm:text-sm text-slate-300">
                      <span className="flex items-center gap-1 font-semibold text-cyan-300">
                        <Target className="w-3.5 h-3.5 text-[#00C0F0]" />
                        <span>{streakChampion.targetExam}</span>
                      </span>
                      {streakChampion.institutionOrOrg && (
                        <>
                          <span className="text-slate-500" aria-hidden="true">·</span>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                            <span>{streakChampion.institutionOrOrg}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 max-w-xl leading-relaxed pt-1">
                      Consistency beats talent. {streakChampion.name} holds the platform's all-time highest daily preparation streak of <b>{streakChampion.maxStreak} consecutive days</b>.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl sm:text-2xl font-black text-white">
                      Be The First Platform Streak Champion! 🏆
                    </h3>
                    <p className="text-xs text-slate-300 max-w-xl leading-relaxed pt-1">
                      No candidate has claimed the top streak crown yet. Complete timed mock exams on consecutive days to feature your name and profile on the national homepage!
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Right Column: Key Streak Metrics & CTA */}
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto shrink-0 justify-center">
              {/* All-Time Record Pill */}
              <div className="grid grid-cols-3 gap-2.5 w-full sm:w-auto">
                <div className="p-3 rounded-2xl bg-black/40 border border-amber-500/40 text-center min-w-[90px]">
                  <div className="text-xl sm:text-2xl font-black font-mono text-amber-400 flex items-center justify-center gap-0.5">
                    <Flame className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{streakChampion?.maxStreak || 0}</span>
                  </div>
                  <div className="text-[10px] font-bold text-amber-300/80 uppercase tracking-wider mt-0.5">
                    Max Streak
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-black/40 border border-slate-700/80 text-center min-w-[90px]">
                  <div className="text-xl sm:text-2xl font-black font-mono text-white">
                    {streakChampion?.currentStreak || 0}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    Now Streak
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-black/40 border border-slate-700/80 text-center min-w-[90px]">
                  <div className="text-xl sm:text-2xl font-black font-mono text-[#00C0F0]">
                    {streakChampion?.examsTaken || 0}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    Exams
                  </div>
                </div>
              </div>

              {/* Challenge CTA Button -> Routes to Custom Exam Page directly */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => onNavigate('create')}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Flame className="w-4 h-4 fill-white" />
                <span>Build Your Daily Streak in Custom Exam</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* What Profile Rewards You Get for Streaks */}
        <div className="rounded-3xl bg-white dark:bg-[#071626] border border-amber-300/60 dark:border-amber-900/40 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <Award className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Daily Streak Milestones &amp; Profile Rewards</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                    What You Unlock
                  </span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Every consecutive day you take a mock exam, your profile evolves with exclusive visual badges and perks:
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-2xl">🎯</div>
              <div className="text-xs font-black text-slate-900 dark:text-white">1 Day Streak</div>
              <div className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400">Aspirant Entry</div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Profile streak counter activated. Daily MCQ exam attempts tracked in real-time.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-1.5">
              <div className="text-2xl">⚡</div>
              <div className="text-xs font-black text-slate-900 dark:text-white">3 Days Streak</div>
              <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">Momentum Drive</div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Bronze Consistency badge unlocked on candidate profile and result sheets.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-1.5">
              <div className="text-2xl">🛡️</div>
              <div className="text-xs font-black text-slate-900 dark:text-white">7 Days Streak</div>
              <div className="text-[11px] font-bold text-orange-600 dark:text-orange-400">Habit Master</div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                1-Week Dedication Shield unlocked. Priority tiebreaker in scheduled exam contests.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-gradient-to-b from-amber-500/15 to-orange-500/15 border-2 border-amber-400 dark:border-amber-500 space-y-1.5 shadow-xs">
              <div className="text-2xl">🔥</div>
              <div className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center justify-between">
                <span>10 Days Streak</span>
                <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded-md font-bold">VIP</span>
              </div>
              <div className="text-[11px] font-black text-amber-700 dark:text-amber-400">Streak Master</div>
              <p className="text-[10px] text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                <b>Special Profile Glow:</b> Golden Flame Avatar halo, Amber profile card &amp; VIP Master Badge!
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/50 space-y-1.5">
              <div className="text-2xl">👑</div>
              <div className="text-xs font-black text-slate-900 dark:text-white">30 Days Streak</div>
              <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400">IT Legend</div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Grandmaster Diamond Crown on profile &amp; permanent platform Hall of Fame feature.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. PLATFORM CORE FEATURES */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#00A86B] text-xs font-bold">
            <Zap className="w-3.5 h-3.5" />
            <span>Built For Serious Aspirants</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Everything You Need To Score In The Top 1%
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Designed specifically around the technical question patterns of Bangladesh recruitment committees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <motion.div
            whileHover={{ y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100/90 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all shadow-xs space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              On-Demand Custom Mocks
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Create custom tests on the fly with 1 to 50 questions. Select single subjects with deep topic filters, or mix multiple subjects for a comprehensive assessment.
            </p>
          </motion.div>

          {/* Card 2 */}
          <motion.div
            whileHover={{ y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100/90 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500 transition-all shadow-xs space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Scheduled Contests
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Join synchronized competitive exams where every candidate receives the exact same questions under standardized time windows and strict anti-cheat conditions.
            </p>
          </motion.div>

          {/* Card 3 */}
          <motion.div
            whileHover={{ y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100/90 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 transition-all shadow-xs space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Nationwide Leaderboards
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Measure your rank against fellow IT job aspirants across Bangladesh. First attempt official scores with time-taken tiebreakers and achievement badges.
            </p>
          </motion.div>

          {/* Card 4 */}
          <motion.div
            whileHover={{ y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100/90 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-500 transition-all shadow-xs space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              In-Depth Performance Analytics
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Identify your high-scoring vs. weak subjects with automated accuracy charts, score trend lines, and detailed question-by-question review sheets.
            </p>
          </motion.div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. POPULAR SCHEDULED EXAMS SECTION (WITH CARD COUNTDOWNS) */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100/80 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#00A86B]" />
              <span>Live Scheduled Competitions</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Trending Scheduled Mock Exams
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Compete under official exam rules with live candidate participation counters
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="text-xs sm:text-sm font-bold text-[#00C0F0] hover:text-cyan-600 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>View All Exams</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {isLoadingExams ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Loading scheduled exams...
          </div>
        ) : scheduledExams.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            No scheduled exams active right now. You can build a custom mock test anytime!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {scheduledExams.slice(0, 3).map((exam) => {
              const now = Date.now();
              const start = new Date(exam.startTime).getTime();
              const end = new Date(exam.endTime).getTime();
              const isLive = now >= start && now <= end;
              const isUpcoming = now < start;
              const participants =
                typeof exam.participantsCount === 'number' ? exam.participantsCount : 18;

              return (
                <motion.div
                  key={exam.id}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 hover:border-cyan-500 transition-all shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {isLive ? (
                        <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white animate-pulse shadow-xs flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                          LIVE NOW
                        </span>
                      ) : isUpcoming ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500 text-white flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            UPCOMING
                          </span>
                          <CountdownTimer date={start} renderer={cardCountdownRenderer} />
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          OPEN FOR PRACTICE
                        </span>
                      )}

                      <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cyan-50 dark:bg-cyan-950 text-[11px] font-bold text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800">
                        <Users className="w-3 h-3 text-cyan-600" />
                        <span>{participants} Candidates</span>
                      </div>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                      {exam.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {exam.description ||
                        'Authentic IT exam modeling Bangladesh Bank & competitive questions.'}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {exam.questionCount} Questions
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {exam.timeMinutes} Mins
                      </span>
                      {exam.negativeMarking > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-rose-600">
                          -0.25 Neg
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('leaderboard-custom', exam.id)}
                      className="px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/60 dark:bg-amber-950/30 hover:border-amber-400 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                      title="View Official Leaderboard for this Exam"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Leaderboard</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartExamPrompt(exam)}
                      className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:opacity-95 text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <span>Take Exam</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* 6. COMPLETE SYLLABUS / SUBJECT MATRIX */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Structured Coverage</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {subjects.length > 0 ? subjects.length : 8} Essential IT Disciplines Covered
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Carefully curated question banks mirroring the weightage in official IT examinations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {subjects.map((sub) => {
            const getIcon = () => {
              switch (sub.iconName) {
                case 'Cpu':
                  return Cpu;
                case 'Network':
                  return Network;
                case 'Database':
                  return Database;
                case 'Binary':
                  return Binary;
                case 'Code':
                  return Code;
                case 'HardDrive':
                  return HardDrive;
                case 'ShieldCheck':
                  return ShieldCheck;
                case 'Globe':
                  return Globe;
                default:
                  return Layers;
              }
            };
            const Icon = getIcon();

            return (
              <motion.div
                key={sub.id}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
                onClick={() => onNavigate('create')}
                className="p-5 rounded-2xl bg-white dark:bg-[#071626] border border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all shadow-xs cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#00A86B] flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      {sub.code}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 transition-colors">
                    {sub.name}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {sub.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-[#00C0F0]">
                  <span>Practice Subject</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. HOW IT WORKS (3 SIMPLE STEPS) */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-50 dark:bg-[#061423] border border-slate-200 dark:border-slate-800 p-8 sm:p-12 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              How To Prepare In 3 Simple Steps
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Get battle-ready for your upcoming IT recruitment exam with zero friction
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              whileHover={{ y: -4 }}
              className="space-y-3 text-center md:text-left"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-cyan-600 text-white font-black text-lg flex items-center justify-center mx-auto md:mx-0 shadow-md">
                1
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Create Account in 30 Seconds
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in with your name and email. Set your target exam (e.g. Bangladesh Bank SO IT) to personalize your candidate profile.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="space-y-3 text-center md:text-left"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00C0F0] to-[#00A86B] text-white font-black text-lg flex items-center justify-center mx-auto md:mx-0 shadow-md">
                2
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Take Timed Mock Exams
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Experience actual exam-hall pressure. Manage your speed against the timer while navigating realistic 0.25 negative marking.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="space-y-3 text-center md:text-left"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white font-black text-lg flex items-center justify-center mx-auto md:mx-0 shadow-md">
                3
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Review, Analyze &amp; Win
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Read step-by-step explanations for every missed question, track your subject accuracy in analytics, and climb the leaderboard.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 8. FREQUENTLY ASKED QUESTIONS (ANIMATED ACCORDION) */}
      {/* =================================================================== */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Everything you need to know about preparing with IT Prep BD
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white dark:bg-[#071626] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-cyan-500' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                        <p className="pt-3">{faq.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 9. BIG CALL TO ACTION BANNER */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl bg-gradient-to-br from-[#00C0F0] via-[#00A86B] to-[#0A2540] text-white p-8 sm:p-14 text-center space-y-6 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-2xl mx-auto space-y-3 relative z-10">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              Ready To Accelerate Your Govt &amp; Bank IT Career?
            </h2>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">
              Join candidates preparing for upcoming recruitment exams. Create your free account today and start your first mock test.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 relative z-10">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenSignup}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white text-[#0A2540] hover:bg-slate-100 font-black text-sm sm:text-base shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-[#00A86B]" />
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onOpenLogin}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white/15 hover:bg-white/20 border border-white/30 text-white font-bold text-sm sm:text-base backdrop-blur-md transition-all cursor-pointer"
            >
              <span>Sign In To Existing Account</span>
            </motion.button>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
