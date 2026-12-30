import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { ExamResult } from '../types';
import { EmptyState } from '../components/EmptyState';
import {
  Calendar,
  Trash2,
  ArrowRight,
  FileQuestion,
  Search,
  Filter
} from 'lucide-react';

interface HistoryViewProps {
  history: ExamResult[];
  onSelectExam: (exam: ExamResult) => void;
  onClearHistory: () => void;
  onCreateExam: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onSelectExam,
  onClearHistory,
  onCreateExam
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('All');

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
      if (res.isConfirmed) {
        onClearHistory();
      }
    });
  };

  // Filter exams
  const filteredHistory = history.filter((item) => {
    const matchesSearch =
      item.examTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.config.subjects.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDiff =
      filterDifficulty === 'All' || item.config.difficulty === filterDifficulty;

    return matchesSearch && matchesDiff;
  });

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Exam History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Review past mock exams, scores, and question solutions.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={handleRequestClearHistory}
            className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {history.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by exam name or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071626] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="w-4 h-4 text-slate-400 shrink-0 hidden sm:inline-block" />
            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="min-h-[44px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071626] text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#00C0F0] font-semibold"
            >
              <option value="All">All Types</option>
              <option value="Mixed">Mixed</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>
      )}

      {/* History List */}
      {history.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No Past Exams Yet"
          description="Take your first IT recruitment preparation test to analyze performance."
          actionLabel="Start a Test Now"
          onAction={onCreateExam}
        />
      ) : filteredHistory.length === 0 ? (
        <div className="text-center py-10 bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500">No exams match your search criteria.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
          {filteredHistory.map((exam) => {
            let badge = 'text-cyan-700 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-300';
            if (exam.accuracy >= 80) {
              badge = 'text-[#00A86B] bg-emerald-50 dark:bg-emerald-950/60';
            } else if (exam.accuracy < 60) {
              badge = 'text-rose-700 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300';
            }

            return (
              <div
                key={exam.id}
                onClick={() => onSelectExam(exam)}
                className="p-3.5 sm:p-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                      {exam.examTitle}
                    </h3>
                    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${badge}`}>
                      {exam.accuracy}% Acc
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate flex items-center gap-2 mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{exam.date}</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    <span>{exam.totalQuestions} Questions</span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                    <span>{Math.floor(exam.timeTakenSeconds / 60)}m {exam.timeTakenSeconds % 60}s</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono">
                    <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      {exam.score} / {exam.totalQuestions}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                      {exam.correctCount}C · {exam.wrongCount}W
                    </div>
                  </div>
                  <ArrowRight className="w-4.5 h-4.5 text-slate-400" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
