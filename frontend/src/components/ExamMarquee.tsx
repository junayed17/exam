import React, { useEffect, useState } from 'react';
import { CustomExam } from '../types';
import { fetchCustomExamsFromDb } from '../utils/api';
import { Clock, Trophy, ChevronRight, Sparkles, Flame, Radio } from 'lucide-react';
import { ExamCountdown } from './ExamCountdown';

interface ExamMarqueeProps {
  onSelectExam?: (exam: CustomExam) => void;
  onNavigate?: (tab: string) => void;
}

export const ExamMarquee: React.FC<ExamMarqueeProps> = ({ onSelectExam, onNavigate }) => {
  const [exams, setExams] = useState<CustomExam[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadExams = async () => {
    try {
      const data = await fetchCustomExamsFromDb();
      if (Array.isArray(data) && data.length > 0) {
        setExams(data);
      }
    } catch (err) {
      console.warn('Could not load marquee exams:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
    const interval = setInterval(loadExams, 20000);
    return () => clearInterval(interval);
  }, []);

  const now = Date.now();

  // Sort exams: live first, then upcoming, then recent
  const sortedExams = [...exams].sort((a, b) => {
    const aStart = new Date(a.startTime).getTime();
    const aEnd = new Date(a.endTime).getTime();
    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();

    const aIsLive = now >= aStart && now <= aEnd;
    const bIsLive = now >= bStart && now <= bEnd;

    if (aIsLive && !bIsLive) return -1;
    if (!aIsLive && bIsLive) return 1;

    const aIsUpcoming = now < aStart;
    const bIsUpcoming = now < bStart;

    if (aIsUpcoming && !bIsUpcoming) return -1;
    if (!aIsUpcoming && bIsUpcoming) return 1;

    return bEnd - aEnd;
  });

  // Default fallback item if no exams in DB
  const displayedExams: CustomExam[] = sortedExams.length > 0
    ? sortedExams
    : [
        {
          id: 'exam_bb_so_it_live_mock',
          title: 'Bangladesh Bank Senior Officer (IT) Live Grand Mock Contest',
          description: 'Official CBT mock exam with 0.25 negative marking and live leaderboard',
          subjects: ['Operating System', 'Computer Network', 'DBMS', 'DSA'],
          questionCount: 20,
          timeMinutes: 20,
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + 7 * 86400000).toISOString(),
          negativeMarking: 0.25,
          totalMarks: 20,
          status: 'live',
        } as CustomExam,
      ];

  const formatSchedule = (exam: CustomExam) => {
    const start = new Date(exam.startTime).getTime();
    const end = new Date(exam.endTime).getTime();

    if (now >= start && now <= end) {
      const remainingMinutes = Math.max(1, Math.round((end - now) / 60000));
      return {
        type: 'live',
        badge: '🔴 LIVE NOW',
        badgeClass: 'bg-rose-600 text-white animate-pulse shadow-rose-500/20 shadow-sm font-black',
        text: `Ends in ${remainingMinutes > 60 ? `${Math.round(remainingMinutes / 60)} hrs` : `${remainingMinutes} mins`}`,
      };
    } else if (now < start) {
      const startsInMinutes = Math.round((start - now) / 60000);
      const startTimeStr = new Date(exam.startTime).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      return {
        type: 'upcoming',
        badge: '⏳ UPCOMING',
        badgeClass: 'bg-amber-500 text-slate-950 font-bold',
        text: startsInMinutes < 120 ? `Starts in ${startsInMinutes} mins (${startTimeStr})` : `Starts ${startTimeStr}`,
      };
    } else {
      return {
        type: 'completed',
        badge: '✅ COMPLETED',
        badgeClass: 'bg-emerald-600 text-white font-bold',
        text: 'Open for unlimited practice',
      };
    }
  };

  const handleExamClick = (exam: CustomExam) => {
    if (onSelectExam) {
      onSelectExam(exam);
    } else if (onNavigate) {
      onNavigate('scheduled');
    }
  };

  const renderExamItems = (prefix: string) => (
    <>
      {displayedExams.map((exam, idx) => {
        const schedule = formatSchedule(exam);
        return (
          <button
            key={`${prefix}-${exam.id}-${idx}`}
            type="button"
            onClick={() => handleExamClick(exam)}
            className="inline-flex items-center gap-2.5 mx-4 hover:text-cyan-300 transition-colors cursor-pointer group shrink-0 select-none"
          >
            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${schedule.badgeClass}`}>
              {schedule.type === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
              {schedule.type === 'upcoming' && <Clock className="w-3 h-3" />}
              {schedule.type === 'completed' && <Trophy className="w-3 h-3" />}
              {schedule.badge}
            </span>

            <span className="font-bold text-slate-100 group-hover:underline max-w-[260px] sm:max-w-md truncate">
              {exam.title}
            </span>

            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/80 shrink-0">
              <ExamCountdown startTime={exam.startTime} endTime={exam.endTime} variant="compact" />
            </span>

            <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/80 hover:bg-cyan-900 px-2 py-0.5 rounded border border-cyan-700/70 flex items-center shrink-0">
              {schedule.type === 'completed' ? 'Practice' : 'Enter Contest'}
              <ChevronRight className="w-3 h-3 inline ml-0.5 group-hover:translate-x-0.5 transition-transform" />
            </span>

            <span className="text-slate-600 select-none">•</span>
          </button>
        );
      })}
    </>
  );

  return (
    <div className="w-full bg-gradient-to-r from-slate-950 via-[#071626] to-slate-950 border-b border-cyan-900/50 text-white text-xs py-1.5 overflow-hidden shadow-inner select-none relative z-30">
      <div className="max-w-7xl mx-auto flex items-center px-2 sm:px-6">
        {/* Left Fixed Badge */}
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('scheduled')}
          className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-300 font-bold text-[11px] shrink-0 mr-3 cursor-pointer transition-colors shadow-xs"
          title="Click to view all scheduled live exams"
        >
          <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
          <span className="whitespace-nowrap font-black">SCHEDULED EXAMS:</span>
        </button>

        {/* CSS Continuous Smooth Auto-scrolling Marquee */}
        <div className="flex-1 overflow-hidden relative group">
          <div className="flex w-max items-center animate-marquee group-hover:[animation-play-state:paused] whitespace-nowrap">
            {renderExamItems('loop-1')}
            {renderExamItems('loop-2')}
            {renderExamItems('loop-3')}
          </div>
        </div>

        {/* Right View All button */}
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('scheduled')}
          className="hidden md:flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-200 ml-3 pl-3 border-l border-slate-700 shrink-0 cursor-pointer"
        >
          <span>All Exams</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>

      <style>{`
        @keyframes marquee-scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }
        .animate-marquee {
          animation: marquee-scroll 32s linear infinite;
        }
      `}</style>
    </div>
  );
};
