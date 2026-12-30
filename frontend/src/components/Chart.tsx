import React from 'react';

interface TrendPoint {
  label: string;
  score: number;
  percentage: number;
  date: string;
}

interface PerformanceTrendChartProps {
  data: TrendPoint[];
}

export const PerformanceTrendChart: React.FC<PerformanceTrendChartProps> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-slate-400">
        No exam history yet
      </div>
    );
  }

  // If only 1 data point, duplicate or pad
  const points = data.length === 1 ? [data[0], data[0]] : data;
  const width = 500;
  const height = 180;
  const padding = 30;

  const maxVal = 100;
  const minVal = 0;

  const getX = (index: number) => {
    return padding + (index / (points.length - 1)) * (width - 2 * padding);
  };

  const getY = (val: number) => {
    return height - padding - (val / (maxVal - minVal)) * (height - 2 * padding);
  };

  const pathD = points.reduce((acc, curr, idx) => {
    const x = getX(idx);
    const y = getY(curr.percentage);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  const areaD = `${pathD} L ${getX(points.length - 1)} ${height - padding} L ${getX(0)} ${height - padding} Z`;

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[420px]">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padding - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="text-[10px] fill-slate-400 font-mono"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={areaD} fill="url(#gradient-accent)" opacity="0.25" />

          {/* Line stroke */}
          <path
            d={pathD}
            fill="none"
            stroke="#00C0F0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Dots */}
          {points.map((pt, idx) => {
            const x = getX(idx);
            const y = getY(pt.percentage);
            return (
              <g key={idx} className="group">
                <circle
                  cx={x}
                  cy={y}
                  r="4.5"
                  className="fill-[#00A86B] stroke-white dark:stroke-[#071626] stroke-2 cursor-pointer transition-transform group-hover:scale-150"
                />
              </g>
            );
          })}

          <defs>
            <linearGradient id="gradient-accent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00C0F0" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#00A86B" stopOpacity="0.0" />
            </linearGradient>
          </defs>
        </svg>

        <div className="flex justify-between px-6 text-[10px] text-slate-400 font-mono mt-1">
          <span>{data[0]?.label || 'Initial'}</span>
          <span>{data[data.length - 1]?.label || 'Latest'}</span>
        </div>
      </div>
    </div>
  );
};

interface SubjectAccuracyBarProps {
  subjects: { name: string; accuracy: number; attempted: number; correct: number }[];
}

export const SubjectAccuracyChart: React.FC<SubjectAccuracyBarProps> = ({ subjects }) => {
  if (subjects.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400">
        No subject analytics yet
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {subjects.map((sub) => {
        let barColor = 'bg-[#00C0F0]';
        if (sub.accuracy >= 75) barColor = 'bg-[#00A86B]';
        else if (sub.accuracy < 50) barColor = 'bg-rose-500';

        return (
          <div key={sub.name} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                {sub.name}
              </span>
              <div className="flex items-center gap-2 font-mono text-slate-500 dark:text-slate-400">
                <span>{sub.correct}/{sub.attempted}</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">{sub.accuracy}%</span>
              </div>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                style={{ width: `${Math.min(100, Math.max(4, sub.accuracy))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface AnswerDistributionProps {
  correct: number;
  wrong: number;
  skipped: number;
}

export const AnswerDistributionChart: React.FC<AnswerDistributionProps> = ({
  correct,
  wrong,
  skipped
}) => {
  const total = correct + wrong + skipped;

  if (total === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400">
        No questions attempted yet
      </div>
    );
  }

  const correctPct = Math.round((correct / total) * 100);
  const wrongPct = Math.round((wrong / total) * 100);
  const skippedPct = 100 - correctPct - wrongPct;

  return (
    <div className="flex flex-col justify-center h-full space-y-4">
      {/* Visual Bar */}
      <div className="h-6 w-full rounded-xl overflow-hidden flex bg-slate-100 dark:bg-slate-800 shadow-inner">
        {correct > 0 && (
          <div
            className="bg-[#00A86B] h-full transition-all"
            style={{ width: `${correctPct}%` }}
            title={`Correct: ${correct} (${correctPct}%)`}
          />
        )}
        {wrong > 0 && (
          <div
            className="bg-rose-500 h-full transition-all"
            style={{ width: `${wrongPct}%` }}
            title={`Wrong: ${wrong} (${wrongPct}%)`}
          />
        )}
        {skipped > 0 && (
          <div
            className="bg-slate-400 dark:bg-slate-600 h-full transition-all"
            style={{ width: `${skippedPct}%` }}
            title={`Skipped: ${skipped} (${skippedPct}%)`}
          />
        )}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/50">
          <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold">Correct</div>
          <div className="text-sm font-bold font-mono text-[#00A86B] mt-0.5">{correct}</div>
          <div className="text-[10px] text-emerald-600 font-mono">{correctPct}%</div>
        </div>

        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/50 dark:border-rose-900/50">
          <div className="text-[11px] text-rose-800 dark:text-rose-300 font-semibold">Wrong</div>
          <div className="text-sm font-bold font-mono text-rose-600 mt-0.5">{wrong}</div>
          <div className="text-[10px] text-rose-500 font-mono">{wrongPct}%</div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
          <div className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">Skipped</div>
          <div className="text-sm font-bold font-mono text-slate-700 dark:text-slate-300 mt-0.5">{skipped}</div>
          <div className="text-[10px] text-slate-500 font-mono">{skippedPct}%</div>
        </div>
      </div>
    </div>
  );
};
