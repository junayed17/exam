import React from 'react';
import { Question } from '../types';
import { Flag, Trash2, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedAnswer: string | undefined;
  isMarkedForReview: boolean;
  onSelectOption: (option: string) => void;
  onClearAnswer: () => void;
  onToggleMarkForReview: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSubmitClick: () => void;
  isFirst: boolean;
  isLast: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  questionNumber,
  totalQuestions,
  selectedAnswer,
  isMarkedForReview,
  onSelectOption,
  onClearAnswer,
  onToggleMarkForReview,
  onPrevious,
  onNext,
  onSubmitClick,
  isFirst,
  isLast
}) => {
  let diffBadge = 'text-blue-600 dark:text-blue-400';
  if (question.difficulty === 'Easy') {
    diffBadge = 'text-emerald-600 dark:text-emerald-400';
  } else if (question.difficulty === 'Hard') {
    diffBadge = 'text-rose-600 dark:text-rose-400';
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-sm flex flex-col justify-between min-h-[500px]">
      <div>
        {/* Top Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">
              Question {questionNumber} of {totalQuestions}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">{question.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{question.topic}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${diffBadge}`}>{question.difficulty}</span>
          </div>

          {/* Quick Mark For Review */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMarkForReview}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                isMarkedForReview
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 ring-1 ring-amber-400/50'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Flag className={`w-3.5 h-3.5 ${isMarkedForReview ? 'fill-current' : ''}`} />
              <span>{isMarkedForReview ? 'Marked for Review' : 'Mark for Review'}</span>
            </button>
          </div>
        </div>

        {/* Question Text */}
        <div className="mb-6">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
            {question.question}
          </h2>
        </div>

        {/* Options List */}
        <div className="space-y-3 mb-6" role="radiogroup" aria-label="Question Options">
          {question.options.map((option, idx) => {
            const isSelected = selectedAnswer === option;
            const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectOption(option)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-all duration-150 flex items-start gap-3.5 group relative ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
                role="radio"
                aria-checked={isSelected}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 group-hover:border-slate-400'
                  }`}
                >
                  {letter}
                </div>
                <div className="flex-1 text-sm text-slate-800 dark:text-slate-200 leading-normal pt-0.5">
                  {option}
                </div>
                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Action Controls */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {selectedAnswer && (
            <button
              type="button"
              onClick={onClearAnswer}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Choice</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={isFirst}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              isFirst
                ? 'opacity-40 cursor-not-allowed text-slate-400'
                : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={onNext}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-all active:scale-95 shadow-sm shadow-blue-500/20"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmitClick}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-all active:scale-95 shadow-sm shadow-emerald-500/20"
            >
              <span>Finish & Submit</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
