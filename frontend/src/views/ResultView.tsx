import React, { useState } from 'react';
import { ExamResult } from '../types';
import { getQuestionPastExams } from '../utils/pastExams';
import { printExamResult, downloadExamPdf } from '../utils/pdfExporter';
import {
  Check,
  X,
  RotateCcw,
  PlusCircle,
  Home,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  HelpCircle,
  Briefcase,
  FileDown,
  Printer,
  ShieldAlert,
  Trophy,
  LayoutDashboard
} from 'lucide-react';

interface ResultViewProps {
  result: ExamResult;
  onRetakeExam: () => void;
  onCreateNewExam: () => void;
  onGoHome: () => void;
  candidateName?: string;
  onViewLeaderboard?: (examId?: string) => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  onRetakeExam,
  onCreateNewExam,
  onGoHome,
  candidateName,
  onViewLeaderboard
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'wrong' | 'correct' | 'skipped'>('all');
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});

  const toggleExplanation = (questionId: string) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const minutesTaken = Math.floor(result.timeTakenSeconds / 60);
  const secondsTaken = result.timeTakenSeconds % 60;

  // Grade calculation
  let badgeText = 'Keep Practicing';
  let gradeColor = 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900';

  if (result.percentage >= 80) {
    badgeText = 'Top Score';
    gradeColor = 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900';
  } else if (result.percentage >= 60) {
    badgeText = 'Passed';
    gradeColor = 'text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/50 border-cyan-200 dark:border-cyan-900';
  } else if (result.percentage >= 40) {
    badgeText = 'Average';
    gradeColor = 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900';
  }

  const userAnswers = result.userAnswers || {};

  // Filtered questions
  const filteredQuestions = (Array.isArray(result.questions) ? result.questions : []).filter((q) => {
    if (!q) return false;
    const userAns = userAnswers[q.id];
    const isAnswered = userAns !== undefined && userAns !== '';
    const isCorrect = userAns === q.correctAnswer;

    if (filterMode === 'wrong') return isAnswered && !isCorrect;
    if (filterMode === 'correct') return isAnswered && isCorrect;
    if (filterMode === 'skipped') return !isAnswered;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* PROCTOR SECURITY VIOLATION BANNER */}
      {result.proctorViolation && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-900/60 p-4 rounded-2xl sm:rounded-3xl flex items-start gap-3.5 text-xs sm:text-sm text-rose-900 dark:text-rose-200 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-rose-800 dark:text-rose-300 text-sm">
              Proctor Security Notice — Auto-Submitted
            </div>
            <p className="text-rose-700 dark:text-rose-400">
              {result.proctorViolationReason || 'Browser tab switch or window minimization was detected during this assessment session. Your test was automatically finalized.'}
            </p>
          </div>
        </div>
      )}

      {/* EXECUTIVE SCORE OVERVIEW CARD */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${gradeColor}`}>
                {badgeText}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {result.date}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white truncate">
              {result.examTitle}
            </h1>
          </div>

          {/* Quick Score */}
          <div className="flex items-center gap-3.5 shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">Final Score</div>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#0A2540] dark:text-white leading-tight">
                {result.score} <span className="text-xs sm:text-sm font-normal text-slate-400">/ {result.totalQuestions}</span>
              </div>
            </div>
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#00C0F0] to-[#00A86B] text-white flex items-center justify-center font-black text-base sm:text-lg shadow-md font-mono">
              {result.percentage}%
            </div>
          </div>
        </div>

        {/* 5-Column Stats Grid */}
        <div className="grid grid-cols-5 gap-2 sm:gap-3 pt-4">
          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/50 text-center">
            <div className="text-xs text-emerald-800 dark:text-emerald-300 font-bold">Correct</div>
            <div className="text-base sm:text-lg font-black font-mono text-[#00A86B] mt-0.5">
              {result.correctCount}
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/50 text-center">
            <div className="text-xs text-rose-800 dark:text-rose-300 font-bold">Wrong</div>
            <div className="text-base sm:text-lg font-black font-mono text-rose-700 dark:text-rose-400 mt-0.5">
              {result.wrongCount}
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xs text-slate-600 dark:text-slate-400 font-bold">Skipped</div>
            <div className="text-base sm:text-lg font-black font-mono text-slate-800 dark:text-slate-300 mt-0.5">
              {result.skippedCount}
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200/60 dark:border-cyan-900/50 text-center">
            <div className="text-xs text-cyan-800 dark:text-cyan-300 font-bold">Accuracy</div>
            <div className="text-base sm:text-lg font-black font-mono text-cyan-700 dark:text-cyan-300 mt-0.5">
              {result.accuracy}%
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xs text-slate-600 dark:text-slate-400 font-bold">Time</div>
            <div className="text-xs sm:text-sm font-bold font-mono text-slate-900 dark:text-white mt-1 truncate">
              {minutesTaken}m {secondsTaken}s
            </div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onRetakeExam}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Exam</span>
          </button>

          <button
            type="button"
            onClick={() => printExamResult(result, candidateName)}
            className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
            title="Print question paper (15 questions per page)"
          >
            <Printer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={() => downloadExamPdf(result, candidateName)}
            className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/60 text-[#0A2540] dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
            title="Download PDF question paper & solutions (15 questions per page)"
          >
            <FileDown className="w-4 h-4 text-[#00C0F0]" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={onCreateNewExam}
            className="min-h-[44px] flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-md shadow-cyan-500/20 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Custom Exam</span>
          </button>

          {onViewLeaderboard && (
            <button
              type="button"
              onClick={() => onViewLeaderboard(result.config?.customExamId)}
              className="min-h-[44px] flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-105 active:scale-95 text-slate-950 text-xs sm:text-sm font-black transition-all shadow-md shadow-amber-500/20 cursor-pointer"
              title="View Leaderboard & Rankings for this Exam"
            >
              <Trophy className="w-4 h-4 text-slate-950 fill-current" />
              <span>Contest Leaderboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-bold transition-all active:scale-95 ml-auto cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Dashboard</span>
          </button>
        </div>
      </div>

      {/* DETAILED QUESTION REVIEW */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Answers Review &amp; Explanations
          </h2>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs sm:text-sm font-bold self-start sm:self-auto">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-[#071626] text-slate-900 dark:text-white font-black shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({result.questions.length})
            </button>
            <button
              onClick={() => setFilterMode('wrong')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterMode === 'wrong'
                  ? 'bg-rose-600 text-white font-black shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Wrong ({result.wrongCount})
            </button>
            <button
              onClick={() => setFilterMode('correct')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterMode === 'correct'
                  ? 'bg-emerald-600 text-white font-black shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Correct ({result.correctCount})
            </button>
            <button
              onClick={() => setFilterMode('skipped')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterMode === 'skipped'
                  ? 'bg-slate-700 text-white font-black shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Skipped ({result.skippedCount})
            </button>
          </div>
        </div>

        {/* Questions List */}
        <div className="space-y-3">
          {filteredQuestions.map((q) => {
            const originalIndex = Array.isArray(result.questions) ? result.questions.findIndex((orig) => orig && orig.id === q.id) : -1;
            const userAns = userAnswers[q.id];
            const isCorrect = userAns === q.correctAnswer;
            const isSkipped = userAns === undefined || userAns === '';
            const isExpOpen = !!expandedExplanations[q.id];
            const pastExams = getQuestionPastExams(q);

            let statusBorder = 'border-emerald-200 dark:border-emerald-900/50';
            let StatusIcon = CheckCircle2;
            let statusTextColor = 'text-emerald-600 dark:text-emerald-400';

            if (isSkipped) {
              statusBorder = 'border-slate-200 dark:border-slate-800';
              StatusIcon = AlertCircle;
              statusTextColor = 'text-slate-400 dark:text-slate-500';
            } else if (!isCorrect) {
              statusBorder = 'border-rose-200 dark:border-rose-900/50';
              StatusIcon = XCircle;
              statusTextColor = 'text-rose-600 dark:text-rose-400';
            }

            return (
              <div
                key={q.id}
                className={`bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs ${statusBorder}`}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 truncate">
                    <span className="font-bold text-slate-900 dark:text-white font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                      #{originalIndex + 1}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{q.subject}</span>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="hidden sm:inline text-slate-400 truncate">{q.topic}</span>
                  </div>

                  <div className={`flex items-center gap-1.5 font-bold ${statusTextColor} shrink-0`}>
                    <StatusIcon className="w-5 h-5" />
                  </div>
                </div>

                {/* Where this question appeared in past competitive exams */}
                {pastExams.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Past Paper:</span>
                    </span>
                    {pastExams.map((exam, eIdx) => (
                      <span
                        key={eIdx}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900 text-xs font-semibold"
                      >
                        {exam}
                      </span>
                    ))}
                  </div>
                )}

                {/* Question Stem (Bigger on mobile) */}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-3.5 leading-relaxed">
                  {q.question}
                </h3>

                {/* Options Review */}
                <div className="space-y-2 mb-3">
                  {q.options.map((opt, optIdx) => {
                    const isOptionCorrect = opt === q.correctAnswer;
                    const isUserPick = opt === userAns;

                    let optStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300';

                    if (isOptionCorrect) {
                      optStyle = 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-bold ring-1 ring-emerald-500/30';
                    } else if (isUserPick && !isOptionCorrect) {
                      optStyle = 'border-rose-400 bg-rose-50/90 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 font-bold ring-1 ring-rose-400/30';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`p-3 sm:p-3.5 rounded-xl border text-sm sm:text-base flex items-start gap-3 transition-colors ${optStyle}`}
                      >
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                            isOptionCorrect
                              ? 'bg-[#00A86B] text-white'
                              : isUserPick
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </div>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {isOptionCorrect && (
                          <span className="text-xs font-bold text-[#00A86B] dark:text-emerald-300 shrink-0 self-center">
                            Correct Answer
                          </span>
                        )}
                        {isUserPick && !isOptionCorrect && (
                          <span className="text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0 self-center">
                            Your Pick
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Expandable Toggle */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => toggleExplanation(q.id)}
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#00C0F0] dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>{isExpOpen ? 'Hide Explanation' : 'View Explanation & Notes'}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isExpOpen && (
                    <div className="mt-2.5 p-3.5 rounded-xl bg-cyan-50/70 dark:bg-[#06182c] border border-cyan-200/80 dark:border-cyan-900/60 text-xs sm:text-sm text-slate-800 dark:text-cyan-100 leading-relaxed animate-in fade-in">
                      <div className="font-bold text-[#0A2540] dark:text-cyan-300 mb-1 flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-[#00A86B]" />
                        <span>Explanation:</span>
                      </div>
                      <p>{q.explanation || 'Detailed syllabus notes will be refreshed in upcoming IT Prep BD updates.'}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
