import React from 'react';
import { UserStats, ExamResult } from '../types';
import { PerformanceTrendChart, SubjectAccuracyChart, AnswerDistributionChart } from '../components/Chart';
import {
  TrendingUp,
  BarChart3
} from 'lucide-react';

interface AnalyticsViewProps {
  stats: UserStats;
  history: ExamResult[];
  onStartExam: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ stats, history }) => {
  // Prepare trend data
  const trendData = React.useMemo(() => {
    return [...history]
      .reverse()
      .map((item, idx) => ({
        label: `T${idx + 1}`,
        score: item.score,
        percentage: item.percentage,
        date: item.date
      }));
  }, [history]);

  // Subject accuracy array for chart
  const subjectChartData = React.useMemo(() => {
    return Object.entries(stats.subjectPerformance)
      .map(([name, data]) => ({
        name,
        accuracy: data.accuracy,
        attempted: data.attempted,
        correct: data.correct
      }))
      .sort((a, b) => b.accuracy - a.accuracy);
  }, [stats.subjectPerformance]);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Performance Analytics
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Real-time metrics derived from your IT Prep BD completed exams.
        </p>
      </div>

      {/* Primary 6 Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Exams</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5 tabular-nums">
            {stats.totalExams}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Questions</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white mt-0.5 tabular-nums">
            {stats.totalQuestionsAttempted}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Avg Score</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#00C0F0] dark:text-cyan-400 mt-0.5 tabular-nums">
            {stats.averageScore}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Accuracy</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#00A86B] mt-0.5 tabular-nums">
            {stats.averageAccuracy}%
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Best Score</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">
            {stats.bestScore}
          </div>
        </div>

        <div className="bg-white dark:bg-[#071626] p-3 rounded-2xl border border-cyan-100/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Avg/Q</div>
          <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {stats.averageTimePerQuestion}s
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Performance Over Time */}
        <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-[#00C0F0]" />
              <span>Score Progression</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">Last {trendData.length} Tests</span>
          </div>

          <div className="h-56 sm:h-64">
            <PerformanceTrendChart data={trendData} />
          </div>
        </div>

        {/* Accuracy by Subject */}
        <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4.5 h-4.5 text-[#00A86B]" />
              <span>Accuracy by Subject</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">{subjectChartData.length} Subjects</span>
          </div>

          <div className="h-56 sm:h-64">
            <SubjectAccuracyChart subjects={subjectChartData} />
          </div>
        </div>
      </div>

      {/* Answer Distribution */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
        <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-3">
          Answer Distribution
        </h3>
        <div className="h-48 sm:h-56">
          <AnswerDistributionChart
            correct={stats.totalCorrect}
            wrong={stats.totalWrong}
            skipped={stats.totalSkipped}
          />
        </div>
      </div>
    </div>
  );
};
