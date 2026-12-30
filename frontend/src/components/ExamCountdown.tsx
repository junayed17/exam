import React, { useState, useEffect } from 'react';
import { Clock, Flame, AlertCircle } from 'lucide-react';

interface TimeLeft {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isLive: boolean;
}

interface ExamCountdownProps {
  startTime: string;
  endTime: string;
  onStatusChange?: () => void;
  variant?: 'card' | 'compact' | 'hero';
}

function calculateTime(startTimeStr: string, endTimeStr: string): TimeLeft {
  const now = Date.now();
  const start = new Date(startTimeStr).getTime();
  const end = new Date(endTimeStr).getTime();

  if (now > end) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, isLive: false };
  }

  if (now >= start && now <= end) {
    const diff = Math.max(0, end - now);
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { totalMs: diff, days: 0, hours, minutes, seconds, isPast: false, isLive: true };
  }

  const diff = Math.max(0, start - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return { totalMs: diff, days, hours, minutes, seconds, isPast: false, isLive: false };
}

export const ExamCountdown: React.FC<ExamCountdownProps> = ({
  startTime,
  endTime,
  onStatusChange,
  variant = 'card'
}) => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTime(startTime, endTime));

  useEffect(() => {
    const timer = setInterval(() => {
      const updated = calculateTime(startTime, endTime);
      setTimeLeft((prev) => {
        // Trigger status change if transitioned from upcoming to live, or live to past
        if ((!prev.isLive && updated.isLive) || (!prev.isPast && updated.isPast)) {
          if (onStatusChange) {
            onStatusChange();
          }
        }
        return updated;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime, endTime, onStatusChange]);

  const pad = (n: number) => String(n).padStart(2, '0');

  // Compact variant (e.g. For marquee or table row)
  if (variant === 'compact') {
    if (timeLeft.isPast) {
      return (
        <span className="text-[11px] font-mono text-emerald-400 font-bold">
          Archived • Practice Open
        </span>
      );
    }

    if (timeLeft.isLive) {
      return (
        <span className="inline-flex items-center gap-1 font-mono font-bold text-rose-400 text-[11px] animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Live Ends: {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400 text-[11px]">
        <Clock className="w-3 h-3 text-amber-400" />
        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
        {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    );
  }

  // Full Card Variant
  if (timeLeft.isPast) {
    return (
      <div className="py-2.5 px-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Leaderboard Sealed
        </span>
        <span className="font-mono text-[11px] text-emerald-500 dark:text-emerald-300">
          Archived for Practice
        </span>
      </div>
    );
  }

  if (timeLeft.isLive) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/70 via-rose-900/40 to-slate-900 border border-rose-500/50 text-white shadow-lg shadow-rose-950/40 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-bold text-rose-400 uppercase tracking-wider text-[11px]">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Live Competition Active
          </span>
          <span className="text-[11px] font-medium text-slate-300">
            Ends In
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-black/40 rounded-xl p-1.5 border border-rose-500/30 backdrop-blur-xs">
            <div className="text-xl sm:text-2xl font-black font-mono text-white tabular-nums">
              {pad(timeLeft.hours)}
            </div>
            <div className="text-[9px] font-bold text-rose-300 uppercase tracking-wider">
              Hours
            </div>
          </div>

          <div className="bg-black/40 rounded-xl p-1.5 border border-rose-500/30 backdrop-blur-xs">
            <div className="text-xl sm:text-2xl font-black font-mono text-white tabular-nums">
              {pad(timeLeft.minutes)}
            </div>
            <div className="text-[9px] font-bold text-rose-300 uppercase tracking-wider">
              Mins
            </div>
          </div>

          <div className="bg-black/40 rounded-xl p-1.5 border border-rose-500/30 backdrop-blur-xs">
            <div className="text-xl sm:text-2xl font-black font-mono text-rose-400 tabular-nums animate-pulse">
              {pad(timeLeft.seconds)}
            </div>
            <div className="text-[9px] font-bold text-rose-300 uppercase tracking-wider">
              Secs
            </div>
          </div>
        </div>
      </div>
    );
  }

  // UPCOMING EXAM COUNTDOWN
  return (
    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 via-[#071626] to-slate-900 border border-amber-500/40 text-white shadow-md shadow-amber-950/20 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs">
          <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
          <span className="uppercase tracking-wider text-[11px]">Exam Starts In:</span>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Upcoming Test
        </span>
      </div>

      {/* 4 Digit Boxes */}
      <div className={`grid ${timeLeft.days > 0 ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5 sm:gap-2 text-center`}>
        {timeLeft.days > 0 && (
          <div className="bg-black/50 rounded-xl p-1.5 border border-amber-500/20">
            <div className="text-lg sm:text-xl font-black font-mono text-amber-300 tabular-nums">
              {pad(timeLeft.days)}
            </div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
              Days
            </div>
          </div>
        )}

        <div className="bg-black/50 rounded-xl p-1.5 border border-amber-500/20">
          <div className="text-lg sm:text-xl font-black font-mono text-white tabular-nums">
            {pad(timeLeft.hours)}
          </div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Hours
          </div>
        </div>

        <div className="bg-black/50 rounded-xl p-1.5 border border-amber-500/20">
          <div className="text-lg sm:text-xl font-black font-mono text-white tabular-nums">
            {pad(timeLeft.minutes)}
          </div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Mins
          </div>
        </div>

        <div className="bg-black/50 rounded-xl p-1.5 border border-amber-500/40 shadow-xs shadow-amber-500/10">
          <div className="text-lg sm:text-xl font-black font-mono text-amber-400 tabular-nums animate-pulse">
            {pad(timeLeft.seconds)}
          </div>
          <div className="text-[9px] font-bold text-amber-400 uppercase tracking-wider">
            Secs
          </div>
        </div>
      </div>
    </div>
  );
};
