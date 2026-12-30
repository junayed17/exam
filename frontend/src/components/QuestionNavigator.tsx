import React from 'react';
import { Question } from '../types';
import { Flag, Check, HelpCircle, X } from 'lucide-react';

interface QuestionNavigatorProps {
  questions: Question[];
  currentIndex: number;
  userAnswers: Record<string, string>;
  markedForReview: Record<string, boolean>;
  onSelectQuestion: (index: number) => void;
  onSubmitExamClick: () => void;
  isMobileModal?: boolean;
  onCloseMobileModal?: () => void;
}

export const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  questions,
  currentIndex,
  userAnswers,
  markedForReview,
  onSelectQuestion,
  onSubmitExamClick,
  isMobileModal = false,
  onCloseMobileModal
}) => {
  // Compute counts
  const answeredCount = questions.filter((q) => userAnswers[q.id] !== undefined && userAnswers[q.id] !== '').length;
  const markedCount = questions.filter((q) => !!markedForReview[q.id]).length;
  const markedAndAnsweredCount = questions.filter(
    (q) => !!markedForReview[q.id] && userAnswers[q.id] !== undefined && userAnswers[q.id] !== ''
  ).length;
  const unansweredCount = questions.length - answeredCount;

  const content = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">Question Navigator</h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {answeredCount} of {questions.length} answered
          </span>
        </div>
        {isMobileModal && onCloseMobileModal && (
          <button
            onClick={onCloseMobileModal}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 text-[11px] mb-4 pb-3 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded bg-emerald-500" />
          <span>Answered ({answeredCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded bg-slate-200 dark:bg-slate-700" />
          <span>Unanswered ({unansweredCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded bg-amber-500" />
          <span>Marked ({markedCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded bg-purple-500" />
          <span>Marked & Done ({markedAndAnsweredCount})</span>
        </div>
      </div>

      {/* Grid of Numbers */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const hasAnswer = userAnswers[q.id] !== undefined && userAnswers[q.id] !== '';
            const isMarked = !!markedForReview[q.id];

            let bgStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200';

            if (isMarked && hasAnswer) {
              bgStyle = 'bg-purple-600 text-white hover:bg-purple-700';
            } else if (isMarked) {
              bgStyle = 'bg-amber-500 text-white hover:bg-amber-600';
            } else if (hasAnswer) {
              bgStyle = 'bg-emerald-600 text-white hover:bg-emerald-700';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  onSelectQuestion(idx);
                  if (isMobileModal && onCloseMobileModal) onCloseMobileModal();
                }}
                className={`h-9 rounded-lg font-bold text-xs flex items-center justify-center relative transition-all duration-150 tabular-nums ${bgStyle} ${
                  isCurrent
                    ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-900 scale-105 z-10'
                    : ''
                }`}
                title={`Question ${idx + 1}`}
              >
                {idx + 1}
                {isMarked && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit Button at Bottom */}
      <div className="pt-4 mt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onSubmitExamClick}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all active:scale-98"
        >
          Submit Exam
        </button>
      </div>
    </div>
  );

  if (isMobileModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
        <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl p-5 max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800">
          <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="w-72 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col h-[560px]">
      {content}
    </div>
  );
};
