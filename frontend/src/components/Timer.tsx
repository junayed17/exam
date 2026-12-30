import React, { useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface TimerProps {
  totalSeconds: number;
  remainingSeconds: number;
  isPaused?: boolean;
}

export const Timer: React.FC<TimerProps> = ({ totalSeconds, remainingSeconds }) => {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isCritical = remainingSeconds <= 60 && remainingSeconds > 0;
  const isWarning = remainingSeconds <= 120 && remainingSeconds > 60;

  let colorClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700';
  let iconClass = 'text-slate-500 dark:text-slate-400';

  if (isCritical) {
    colorClasses = 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 animate-pulse';
    iconClass = 'text-rose-600 dark:text-rose-400';
  } else if (isWarning) {
    colorClasses = 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800';
    iconClass = 'text-amber-600 dark:text-amber-400';
  }

  // Progress percentage
  const progressPercent = totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;

  return (
    <div
      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border font-mono font-bold text-sm sm:text-base transition-colors ${colorClasses}`}
      role="timer"
      aria-live="polite"
      title={`Time Remaining: ${formattedTime}`}
    >
      {isCritical ? (
        <AlertTriangle className={`w-4 h-4 sm:w-5 sm:h-5 ${iconClass}`} />
      ) : (
        <Clock className={`w-4 h-4 sm:w-5 sm:h-5 ${iconClass}`} />
      )}
      <span className="tabular-nums tracking-wider">{formattedTime}</span>
    </div>
  );
};
