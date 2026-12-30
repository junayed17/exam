import React, { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import { Question, ExamConfig, ExamResult } from '../types';
import { Timer } from '../components/Timer';
import {
  ArrowLeft,
  Trash2,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import {
  playWarningSound,
  playOptionSelectSound,
  playTimerChime
} from '../utils/soundEffects';

interface ExamScreenViewProps {
  config: ExamConfig;
  questions: Question[];
  onFinishExam: (result: ExamResult) => void;
  onExitExam: () => void;
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const ExamScreenView: React.FC<ExamScreenViewProps> = ({
  config,
  questions,
  onFinishExam,
  onExitExam,
  showToast
}) => {
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = sessionStorage.getItem('itprepbd_active_exam_answers');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  // Keep exam answers saved in sessionStorage across reloads
  useEffect(() => {
    try {
      sessionStorage.setItem('itprepbd_active_exam_answers', JSON.stringify(userAnswers));
    } catch {}
  }, [userAnswers]);

  // Proctor Mode active for scheduled live exams (or if flagged in config)
  const isProctorActive = Boolean(config.customExamId || config.isProctored);
  const isSubmittedRef = React.useRef<boolean>(false);
  const hasTriggeredViolationRef = React.useRef<boolean>(false);
  const hasShownProctorNoticeRef = React.useRef<boolean>(false);
  const isArmedRef = React.useRef<boolean>(false);

  // Timer state
  const totalSeconds = config.timeMinutes * 60;
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    try {
      const saved = sessionStorage.getItem('itprepbd_active_remaining_seconds');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0 && parsed <= totalSeconds) {
          return parsed;
        }
      }
    } catch {}
    return totalSeconds;
  });
  const remainingSecondsRef = React.useRef<number>(remainingSeconds);
  remainingSecondsRef.current = remainingSeconds;

  // Select an option for a question
  const handleSelectOption = (questionId: string, option: string) => {
    playOptionSelectSound();
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: option
    }));
  };

  // Clear answer for a question
  const handleClearAnswer = (questionId: string, qIndex: number) => {
    setUserAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    showToast('info', `Cleared answer for Q#${qIndex + 1}`);
  };

  // Smooth scroll to a specific question on page
  const scrollToQuestion = (index: number) => {
    const el = document.getElementById(`question-card-${index}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Compute final result & submit
  const executeSubmission = useCallback((isProctorViolation = false, violationReason?: string) => {
    if (isSubmittedRef.current && !isProctorViolation) return;
    isSubmittedRef.current = true;

    const timeTaken = Math.max(1, totalSeconds - remainingSecondsRef.current);

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const wrongQuestionIds: string[] = [];

    questions.forEach((q) => {
      const ans = userAnswers[q.id];
      if (ans === undefined || ans === '') {
        skippedCount++;
      } else if (ans === q.correctAnswer) {
        correctCount++;
      } else {
        wrongCount++;
        wrongQuestionIds.push(q.id);
      }
    });

    const totalQuestions = questions.length;
    const accuracy =
      totalQuestions - skippedCount > 0
        ? Math.round((correctCount / (totalQuestions - skippedCount)) * 100)
        : 0;
    const percentage = Math.round((correctCount / totalQuestions) * 100);

    const dateStr = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const result: ExamResult = {
      id: `exam-${Date.now()}`,
      examTitle: config.examTitle || 'IT Prep BD Exam',
      date: dateStr,
      timestamp: Date.now(),
      config,
      score: correctCount,
      totalQuestions,
      correctCount,
      wrongCount,
      skippedCount,
      accuracy,
      percentage,
      timeTakenSeconds: timeTaken,
      questions,
      userAnswers,
      markedForReview: {},
      wrongQuestionIds,
      proctorViolation: isProctorViolation,
      proctorViolationReason: violationReason
    };

    onFinishExam(result);
  }, [totalSeconds, questions, userAnswers, config, onFinishExam]);

  const executeSubmissionRef = React.useRef(executeSubmission);
  executeSubmissionRef.current = executeSubmission;

  // Proctor Mode Notice: Shown EXACTLY ONCE when candidate enters the exam
  useEffect(() => {
    if (!isProctorActive) return;
    if (hasShownProctorNoticeRef.current) return;
    hasShownProctorNoticeRef.current = true;

    Swal.fire({
      title: '🛡️ Proctor Security Active',
      html: `
        <div style="text-align: left; font-size: 14px; line-height: 1.6; color: #334155; padding: 4px 0;">
          <p style="color: #dc2626; font-weight: 700; margin-bottom: 8px;">
            ⚠️ Competitive Exam Proctoring Mode
          </p>
          <p style="color: #0f172a; font-weight: 600; margin-bottom: 8px;">
            Leaving this tab or switching windows will automatically submit your exam immediately.
          </p>
          <p style="font-size: 12.5px; color: #64748b;">
            Please stay on this test screen until you complete and submit your answers.
          </p>
        </div>
      `,
      icon: 'warning',
      confirmButtonText: 'I Understand, Begin Test',
      confirmButtonColor: '#00A86B',
      allowOutsideClick: false,
      allowEscapeKey: false
    }).then(() => {
      // Arm the tab switch detector 2 seconds after user confirms alert
      setTimeout(() => {
        isArmedRef.current = true;
      }, 2000);
    });
  }, []);

  // Proctor Tab-Switching Detection: Listens once with a safety grace buffer
  useEffect(() => {
    if (!isProctorActive) return;

    // Fallback timer to arm if user closed modal immediately
    const armTimer = setTimeout(() => {
      isArmedRef.current = true;
    }, 4500);

    const handleVisibilityChange = () => {
      if (!isArmedRef.current) return;
      if (document.hidden && !isSubmittedRef.current && !hasTriggeredViolationRef.current) {
        hasTriggeredViolationRef.current = true;
        isSubmittedRef.current = true;
        playWarningSound();

        Swal.fire({
          title: '🚨 Tab Switch Detected!',
          html: `
            <div style="text-align: left; font-size: 14px; padding: 6px 0;">
              <p style="color: #ef4444; font-weight: bold; margin-bottom: 8px;">
                Proctor Security Violation
              </p>
              <p style="margin-bottom: 8px;">
                Leaving this exam tab or switching windows is strictly forbidden in scheduled competitive tests.
              </p>
              <p style="color: #64748b; font-size: 13px;">
                Your test session has been finalized and auto-submitted.
              </p>
            </div>
          `,
          icon: 'error',
          confirmButtonText: 'View My Score & Solutions',
          confirmButtonColor: '#ef4444',
          allowOutsideClick: false,
          allowEscapeKey: false
        }).then(() => {
          executeSubmissionRef.current(true, 'Tab-Switch Detected: Browser tab was switched or window was minimized during proctored exam.');
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearTimeout(armTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Counts for submission summary
  const answeredCount = questions.filter(
    (q) => userAnswers[q.id] !== undefined && userAnswers[q.id] !== ''
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);

  // Stable Timer Tick (interval never resets on answer selection)
  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === 300) {
          playTimerChime();
          showToast('warning', '5 minutes remaining in this test session!', 'Time Warning');
        } else if (prev === 60) {
          playTimerChime();
          showToast('warning', '1 minute remaining! Finalize your answers now.', 'Final Minute');
        }

        if (prev <= 1) {
          clearInterval(interval);
          try {
            sessionStorage.removeItem('itprepbd_active_remaining_seconds');
          } catch {}
          if (!isSubmittedRef.current && !hasTriggeredViolationRef.current) {
            isSubmittedRef.current = true;
            Swal.fire({
              title: 'Time is Up!',
              text: 'Your exam time has ended. Calculating and submitting your score...',
              icon: 'info',
              confirmButtonText: 'View Result',
              confirmButtonColor: '#00A86B',
              allowOutsideClick: false
            }).then(() => {
              executeSubmissionRef.current();
            });
          }
          return 0;
        }
        const nextSec = prev - 1;
        try {
          sessionStorage.setItem('itprepbd_active_remaining_seconds', String(nextSec));
        } catch {}
        return nextSec;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showToast]);

  // Request Exit Confirmation
  const handleRequestExit = () => {
    Swal.fire({
      title: 'Exit Exam?',
      text: 'Your progress in this test session will be lost.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Exit',
      cancelButtonText: 'Continue Exam',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#00A86B'
    }).then((res) => {
      if (res.isConfirmed) {
        try {
          sessionStorage.removeItem('itprepbd_active_remaining_seconds');
          sessionStorage.removeItem('itprepbd_active_exam_answers');
          sessionStorage.removeItem('itprepbd_active_exam_config');
          sessionStorage.removeItem('itprepbd_active_exam_questions');
        } catch {}
        onExitExam();
      }
    });
  };

  // Request Manual Submission Confirmation
  const handleRequestSubmit = () => {
    const isAllAnswered = unansweredCount === 0;

    let warningHtml = `
      <div style="font-size: 14px; text-align: left; padding: 10px 0;">
        <p style="margin-bottom: 8px;"><strong>Total Questions:</strong> ${questions.length}</p>
        <p style="color: #00A86B; margin-bottom: 8px;"><strong>Answered:</strong> ${answeredCount}</p>
        <p style="color: #f59e0b; margin-bottom: 8px;"><strong>Skipped / Unanswered:</strong> ${unansweredCount}</p>
        <p style="color: #64748b; font-size: 13px;">Remaining Time: ${Math.floor(remainingSeconds / 60)}m ${remainingSeconds % 60}s</p>
      </div>
    `;

    Swal.fire({
      title: isAllAnswered ? 'Submit Exam?' : 'Confirm Submission?',
      html: warningHtml,
      icon: isAllAnswered ? 'question' : 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Submit Exam',
      cancelButtonText: 'Review Questions',
      confirmButtonColor: '#00A86B',
      cancelButtonColor: '#64748b'
    }).then((res) => {
      if (res.isConfirmed) {
        executeSubmission();
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#061424] pb-0 mb-0 flex flex-col justify-between">
      {/* STICKY TOP HEADER: Clean Title, Timer, and Real-time Question Number Indicator Strip */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#071626]/95 backdrop-blur-md border-b border-cyan-100 dark:border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Main Top Row */}
          <div className="flex items-center justify-between h-12 sm:h-14 gap-2">
            {/* Left: Exit button & Exam title */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleRequestExit}
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                title="Exit exam"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="truncate">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {config.examTitle || 'IT Prep BD Assessment'}
                </h1>
              </div>
            </div>

            {/* Middle: Timer */}
            <div className="shrink-0">
              <Timer totalSeconds={totalSeconds} remainingSeconds={remainingSeconds} />
            </div>

            {/* Right: Answered Progress Badge & Proctor Badge */}
            <div className="flex items-center gap-1.5 shrink-0">
              {isProctorActive && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 animate-pulse" title="Anti-Cheating Proctor Active: Tab switching auto-submits">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span className="hidden sm:inline">Proctor Active</span>
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-800 text-xs sm:text-sm font-mono font-bold text-cyan-800 dark:text-cyan-300">
                {answeredCount}/{questions.length} Ans
              </span>
            </div>
          </div>

          {/* Row 2: Live Question Numbers Indicator Strip (Answered / Skipped) */}
          <div className="py-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider shrink-0 mr-0.5">
              Q:
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {questions.map((q, idx) => {
                const isAnswered = userAnswers[q.id] !== undefined && userAnswers[q.id] !== '';

                let btnStyle =
                  'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-cyan-400';
                if (isAnswered) {
                  btnStyle = 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white border-transparent font-bold shadow-xs';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => scrollToQuestion(idx)}
                    className={`h-8 min-w-[32px] px-2 rounded-lg text-xs sm:text-sm font-mono font-bold flex items-center justify-center shrink-0 transition-colors cursor-pointer ${btnStyle}`}
                    title={`Question ${idx + 1}: ${
                      isAnswered ? 'Answered' : 'Skipped/Unanswered'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progress Bar under header */}
          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-[#00C0F0] via-[#00B4D8] to-[#00A86B] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Container: All MCQs rendered on one single page */}
      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 flex-1 w-full">
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 items-start">
          {/* ALL QUESTIONS LIST */}
          <div className="flex-1 w-full space-y-4 sm:space-y-5">
            {/* Proctor Security Mode Active Alert */}
            {isProctorActive && (
              <div className="bg-rose-50/90 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-900/60 p-3 sm:p-3.5 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm text-rose-900 dark:text-rose-200 shadow-xs">
                <div className="flex items-center gap-2.5 font-bold">
                  <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    Proctor Security Active: Leaving this tab or switching windows will automatically submit your exam immediately.
                  </span>
                </div>
              </div>
            )}

            {/* Real-time Status Legend Banner */}
            <div className="bg-cyan-50/80 dark:bg-[#071626] border border-cyan-200 dark:border-cyan-900/60 px-4 py-2.5 rounded-2xl flex items-center justify-between text-xs sm:text-sm text-[#0A2540] dark:text-cyan-200 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 font-bold">
                  <span className="w-3 h-3 rounded-full bg-[#00A86B] inline-block shadow-xs" />
                  <span>Answered ({answeredCount})</span>
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
                  <span className="w-3 h-3 rounded-full bg-slate-300 dark:bg-slate-700 inline-block" />
                  <span>Skipped ({unansweredCount})</span>
                </span>
              </div>
              <span className="font-mono text-xs sm:text-sm text-[#00C0F0] dark:text-cyan-300 font-extrabold shrink-0 ml-1">
                {unansweredCount} remaining
              </span>
            </div>

            {questions.map((question, qIndex) => {
              const selectedAnswer = userAnswers[question.id];
              const isAnswered = selectedAnswer !== undefined && selectedAnswer !== '';

              return (
                <div
                  key={question.id}
                  id={`question-card-${qIndex}`}
                  className={`bg-white dark:bg-[#071626] rounded-2xl sm:rounded-3xl border transition-all p-4 sm:p-6 shadow-xs ${
                    isAnswered
                      ? 'border-cyan-400 dark:border-cyan-500/50 ring-2 ring-cyan-500/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Top Bar for Question */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-3.5 border-b border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 truncate">
                      <span className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950 text-[#0A2540] dark:text-cyan-300 font-bold text-xs sm:text-sm flex items-center justify-center font-mono shrink-0 border border-cyan-200/60 dark:border-cyan-800">
                        {qIndex + 1}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {question.subject}
                      </span>
                      <span className="hidden sm:inline" aria-hidden="true">·</span>
                      <span className="hidden sm:inline text-slate-400 truncate">{question.topic}</span>
                    </div>

                    {/* Clear button if answered */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAnswered && (
                        <button
                          type="button"
                          onClick={() => handleClearAnswer(question.id, qIndex)}
                          className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-rose-500 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Answer</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Question Text (Bigger font for mobile comfort) */}
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4 leading-relaxed">
                    {question.question}
                  </h3>

                  {/* 4 MCQ Options (Generously sized for thumb tapping and readability) */}
                  <div className="space-y-3" role="radiogroup" aria-label={`Question ${qIndex + 1} Options`}>
                    {question.options.map((option, optIdx) => {
                      const isSelected = selectedAnswer === option;
                      const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx);

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(question.id, option)}
                          className={`w-full text-left min-h-[52px] sm:min-h-[56px] p-3.5 sm:p-4 rounded-xl border transition-all flex items-start gap-3.5 select-none cursor-pointer ${
                            isSelected
                              ? 'border-[#00C0F0] bg-cyan-50/90 dark:bg-cyan-950/50 dark:border-cyan-400 ring-2 ring-cyan-500/25'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                          }`}
                          role="radio"
                          aria-checked={isSelected}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs sm:text-sm shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {letter}
                          </div>
                          <span className="flex-1 text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed pt-0.5 font-medium">
                            {option}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-5 h-5 text-[#00A86B] dark:text-[#00C0F0] shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Bottom Submit Section */}
            <div className="pt-2 pb-6">
              <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#0A2540] text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-cyan-500/30">
                <div className="text-center sm:text-left">
                  <div className="text-base sm:text-lg font-bold text-white">
                    All Questions Reviewed?
                  </div>
                  <div className="text-xs sm:text-sm text-cyan-100/80 mt-1">
                    Answered: <span className="font-bold text-[#00A86B] font-mono">{answeredCount}</span> / {questions.length} · Skipped: <span className="font-bold text-slate-300 font-mono">{unansweredCount}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRequestSubmit}
                  className="w-full sm:w-auto min-h-[50px] px-8 py-3 bg-gradient-to-r from-[#00C0F0] via-[#00B4D8] to-[#00A86B] hover:brightness-110 text-white font-black text-base rounded-xl shadow-lg shadow-cyan-500/25 transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  Submit Exam
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP STICKY QUESTION NAVIGATOR SIDEBAR */}
          <div className="hidden lg:block shrink-0 sticky top-24 w-76 bg-white dark:bg-[#071626] rounded-2xl border border-cyan-100 dark:border-slate-800 p-4 shadow-sm h-[540px] flex flex-col justify-between">
            <div className="flex flex-col h-full">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800 mb-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Question Index
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#00C0F0] dark:text-cyan-300">
                    {answeredCount}/{questions.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-slate-500 mt-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00A86B]" />
                    Ans ({answeredCount})
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    Skip ({unansweredCount})
                  </span>
                </div>
              </div>

              {/* Grid of numbers */}
              <div className="flex-1 overflow-y-auto pr-1">
                <div className="grid grid-cols-5 gap-1.5">
                  {questions.map((q, idx) => {
                    const isAnswered = userAnswers[q.id] !== undefined && userAnswers[q.id] !== '';

                    let style =
                      'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200';
                    if (isAnswered) {
                      style = 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white hover:brightness-110 font-bold';
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => scrollToQuestion(idx)}
                        className={`h-8 rounded-lg font-bold text-xs flex items-center justify-center transition-all cursor-pointer ${style}`}
                        title={`Scroll to Question ${idx + 1}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit CTA in Sidebar */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={handleRequestSubmit}
                  className="w-full py-2.5 bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-110 text-white font-bold text-sm rounded-xl shadow-xs cursor-pointer"
                >
                  Submit Exam
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
