import React, { useState, useMemo, useEffect } from 'react';
import { Question, Difficulty, Subject, Topic } from '../types';
import { fetchSubjectsFromDb, fetchTopicsFromDb } from '../utils/api';
import { EmptyState } from '../components/EmptyState';
import {
  BookOpen,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  RotateCcw,
  Check,
  CheckSquare,
  Square,
  HelpCircle,
  Zap,
  Target
} from 'lucide-react';

interface PracticeViewProps {
  wrongQuestionIds: string[];
  initialMode?: 'standard' | 'wrong';
  onRemoveWrongId: (id: string) => void;
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
  onCreateExam: () => void;
  questionsPool?: Question[];
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  wrongQuestionIds,
  initialMode = 'standard',
  onRemoveWrongId,
  showToast,
  onCreateExam,
  questionsPool = []
}) => {
  const [dbSubjects, setDbSubjects] = useState<Subject[]>([]);
  const [dbTopics, setDbTopics] = useState<Topic[]>([]);

  useEffect(() => {
    Promise.all([fetchSubjectsFromDb(), fetchTopicsFromDb()]).then(([subs, tops]) => {
      if (subs && subs.length > 0) {
        setDbSubjects(subs);
        setSelectedSubject(subs[0].name);
      }
      if (tops && tops.length > 0) {
        setDbTopics(tops);
      }
    });
  }, []);

  const allAvailableQuestions = useMemo(() => {
    return questionsPool || [];
  }, [questionsPool]);

  // Mode: standard vs wrong questions
  const [practiceMode, setPracticeMode] = useState<'standard' | 'wrong'>(
    initialMode === 'wrong' && wrongQuestionIds.length > 0 ? 'wrong' : 'standard'
  );

  // Setup filters for standard practice
  const [selectedSubject, setSelectedSubject] = useState<string>('Operating System');
  const [selectedTopic, setSelectedTopic] = useState<string>('All Topics');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('Mixed');
  const [practiceCount, setPracticeCount] = useState<number>(10);

  // Active practice session state
  const [isPracticing, setIsPracticing] = useState<boolean>(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answersState, setAnswersState] = useState<Record<string, { selected: string; isSubmitted: boolean }>>({});
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  // Wrong questions from question bank
  const wrongQuestions = useMemo(() => {
    return allAvailableQuestions.filter((q) => wrongQuestionIds.includes(q.id));
  }, [wrongQuestionIds, allAvailableQuestions]);

  // Dynamic subjects list from database
  const subjectsList = useMemo(() => {
    if (dbSubjects.length > 0) return dbSubjects;
    const uniqueNames = Array.from(new Set(allAvailableQuestions.map((q) => q.subject))).filter(Boolean);
    return uniqueNames.map((name, idx) => ({
      id: `sub_${idx}`,
      name,
      code: name.slice(0, 3).toUpperCase(),
      description: '',
      iconName: 'Layers',
      color: 'cyan',
    }));
  }, [dbSubjects, allAvailableQuestions]);

  // Topics for selected subject from dynamic database records
  const availableTopics = useMemo(() => {
    const subObj = subjectsList.find((s) => s.name === selectedSubject);
    const fromDb = dbTopics.filter(
      (t) =>
        t.subjectId === subObj?.id ||
        t.subjectId?.toLowerCase() === selectedSubject.toLowerCase() ||
        t.subjectId === subObj?.code?.toLowerCase()
    );
    if (fromDb.length > 0) return fromDb;
    const fromQ = Array.from(
      new Set(allAvailableQuestions.filter((q) => q.subject === selectedSubject).map((q) => q.topic))
    ).filter(Boolean);
    return fromQ.map((name, idx) => ({
      id: `top_${idx}`,
      subjectId: selectedSubject,
      name,
    }));
  }, [selectedSubject, dbTopics, subjectsList, allAvailableQuestions]);

  // Start Practice Session
  const handleStartPractice = () => {
    let pool: Question[] = [];

    if (practiceMode === 'wrong') {
      if (wrongQuestions.length === 0) {
        showToast('info', 'No wrong questions currently saved in your bank.');
        return;
      }
      pool = [...wrongQuestions];
    } else {
      pool = allAvailableQuestions.filter((q) => {
        if (q.subject !== selectedSubject) return false;
        if (selectedTopic && selectedTopic !== 'All Topics' && q.topic !== selectedTopic) return false;
        if (selectedDifficulty !== 'Mixed' && q.difficulty !== selectedDifficulty) return false;
        return true;
      });
    }

    if (pool.length === 0) {
      showToast('warning', 'No questions found matching your practice criteria.');
      return;
    }

    // Limit count
    const sessionQuestions = pool.slice(0, practiceCount);
    setActiveQuestions(sessionQuestions);
    setCurrentIndex(0);
    setAnswersState({});
    setIsPracticing(true);
  };

  const currentQ = activeQuestions[currentIndex];
  const currentAnswer = currentQ ? answersState[currentQ.id] : undefined;

  const handleSelectOption = (option: string) => {
    if (!currentQ || currentAnswer?.isSubmitted) return;
    setAnswersState((prev) => ({
      ...prev,
      [currentQ.id]: {
        selected: option,
        isSubmitted: true
      }
    }));
  };

  const handleMarkAsMastered = (questionId: string) => {
    onRemoveWrongId(questionId);
    setMasteredIds((prev) => [...prev, questionId]);
    showToast('success', 'Question removed from your Wrong Bank!');
  };

  const handleNext = () => {
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // If currently practicing, render the interactive practice card
  if (isPracticing && currentQ) {
    const isSubmitted = !!currentAnswer?.isSubmitted;
    const isCorrect = currentAnswer?.selected === currentQ.correctAnswer;
    const isFromWrongPool = practiceMode === 'wrong';
    const isAlreadyMastered = masteredIds.includes(currentQ.id);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPracticing(false)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Exit Practice</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {practiceMode === 'wrong' ? 'Wrong Bank Drill' : 'Topic Practice'}
            </span>
          </div>

          <div className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
            {currentIndex + 1} of {activeQuestions.length}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
          />
        </div>

        {/* Question Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{currentQ.subject}</span>
              <span>·</span>
              <span>{currentQ.topic}</span>
              <span>·</span>
              <span className="font-mono">{currentQ.difficulty}</span>
            </div>

            {isFromWrongPool && !isAlreadyMastered && isSubmitted && isCorrect && (
              <button
                type="button"
                onClick={() => handleMarkAsMastered(currentQ.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 text-xs font-bold border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark Mastered & Remove</span>
              </button>
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
            {currentQ.question}
          </h2>

          {/* Interactive Options with Immediate Feedback */}
          <div className="space-y-3">
            {currentQ.options.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = currentAnswer?.selected === option;
              const isRightAnswer = option === currentQ.correctAnswer;

              let btnStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800/80';

              if (isSubmitted) {
                if (isRightAnswer) {
                  btnStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-semibold ring-2 ring-emerald-500/20';
                } else if (isSelected && !isRightAnswer) {
                  btnStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 font-semibold ring-2 ring-rose-500/20';
                } else {
                  btnStyle = 'opacity-60 border-slate-200 dark:border-slate-800';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() => handleSelectOption(option)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${btnStyle}`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSubmitted && isRightAnswer
                          ? 'bg-emerald-600 text-white'
                          : isSubmitted && isSelected
                          ? 'bg-rose-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {letter}
                    </div>
                    <span className="text-sm pt-0.5 leading-normal">{option}</span>
                  </div>

                  {isSubmitted && isRightAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  {isSubmitted && isSelected && !isRightAnswer && (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Immediate Reveal of Detailed Explanation */}
          {isSubmitted && (
            <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Concept Explanation</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {currentQ.explanation}
              </p>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold ${
                currentIndex === 0
                  ? 'opacity-30 cursor-not-allowed text-slate-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIndex < activeQuestions.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-500/20"
              >
                <span>Next Question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsPracticing(false)}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>Finish Practice</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Configuration Screen
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Interactive Practice Mode
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Learn without timer pressure: get instant feedback, examine answer breakdowns, and master missed questions.
        </p>
      </div>

      {/* Mode Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPracticeMode('standard')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            practiceMode === 'standard'
              ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              Topic / Subject Practice
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a target subject and focus module to practice step-by-step
          </p>
        </button>

        <button
          type="button"
          onClick={() => setPracticeMode('wrong')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            practiceMode === 'wrong'
              ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/40 ring-2 ring-rose-500/20'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                Practice Wrong Questions
              </span>
            </div>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300">
              {wrongQuestionIds.length} saved
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drill into questions you previously missed until you achieve 100% mastery
          </p>
        </button>
      </div>

      {practiceMode === 'wrong' ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Saved Mistakes Pool ({wrongQuestions.length} Questions)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Whenever you submit an exam, any wrong answer is automatically catalogued here for review.
              </p>
            </div>
          </div>

          {wrongQuestions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <span>Your wrong questions bank is empty! Keep up the great work or take an exam to test yourself.</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Practicing up to {Math.min(wrongQuestions.length, practiceCount)} questions</span>
                <span className="font-mono">{wrongQuestions.length} Total</span>
              </div>

              <button
                type="button"
                onClick={handleStartPractice}
                className="w-full py-3.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-rose-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Start Practicing Wrong Questions</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          {/* Subject selection */}
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Select Subject
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {subjectsList.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(sub.name);
                    setSelectedTopic('All Topics');
                  }}
                  className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                    selectedSubject === sub.name
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          </div>

          {/* Topic selection */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
              Select Topic
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedTopic('All Topics')}
                className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                  selectedTopic === 'All Topics'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                All Topics ({selectedSubject})
              </button>
              {availableTopics.map((top) => (
                <button
                  key={top.id}
                  type="button"
                  onClick={() => setSelectedTopic(top.name)}
                  className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all truncate ${
                    selectedTopic === top.name
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                  title={top.name}
                >
                  {top.name}
                </button>
              ))}
            </div>
          </div>

          {/* Count and Difficulty */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                Questions to Practice
              </label>
              <div className="flex gap-2">
                {[5, 10, 15, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPracticeCount(num)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      practiceCount === num
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                Difficulty
              </label>
              <div className="flex gap-2">
                {(['Mixed', 'Easy', 'Medium', 'Hard'] as Difficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      selectedDifficulty === diff
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={handleStartPractice}
              className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Launch Interactive Practice</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
