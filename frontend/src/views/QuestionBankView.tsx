import React, { useState, useMemo, useEffect } from 'react';
import { Question, Difficulty, Subject } from '../types';
import { addQuestionToDb, deleteQuestionFromDb, fetchSubjectsFromDb } from '../utils/api';
import {
  Database,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  BookOpen,
  Sparkles,
  Tag,
  AlertCircle,
  RefreshCw,
  Trash2,
  Layers,
  Award,
  Check
} from 'lucide-react';

interface QuestionBankViewProps {
  questions: Question[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
  onStartExamWithSubject?: (subject: string) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  questions,
  isLoading,
  onRefresh,
  showToast,
  onStartExamWithSubject,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dbSubjects, setDbSubjects] = useState<Subject[]>([]);

  useEffect(() => {
    fetchSubjectsFromDb().then((subs) => {
      if (subs && subs.length > 0) setDbSubjects(subs);
    });
  }, []);

  const subjectsList = useMemo(() => {
    if (dbSubjects.length > 0) return dbSubjects;
    const uniqueNames = Array.from(new Set(questions.map((q) => q.subject))).filter(Boolean);
    return uniqueNames.map((name, idx) => ({
      id: `sub_${idx}`,
      name,
      code: name.slice(0, 3).toUpperCase(),
      description: '',
      iconName: 'Layers',
      color: 'cyan',
    }));
  }, [dbSubjects, questions]);

  // New question form state
  const [formSubject, setFormSubject] = useState<string>('Operating System');
  const [formTopic, setFormTopic] = useState<string>('');
  const [formQuestion, setFormQuestion] = useState<string>('');
  const [formOptions, setFormOptions] = useState<string[]>(['', '', '', '']);
  const [formCorrectIndex, setFormCorrectIndex] = useState<number>(0);
  const [formExplanation, setFormExplanation] = useState<string>('');
  const [formDifficulty, setFormDifficulty] = useState<Difficulty>('Medium');
  const [formPastExam, setFormPastExam] = useState<string>('');

  // Handle refresh
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      showToast('success', `Synced ${questions.length} questions live from MongoDB Atlas!`);
    } catch {
      showToast('error', 'Failed refreshing from database.');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filtered questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedSubject !== 'All' && q.subject !== selectedSubject) {
        return false;
      }
      if (selectedDifficulty !== 'All' && q.difficulty !== selectedDifficulty) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesQ = q.question.toLowerCase().includes(query);
        const matchesTopic = q.topic.toLowerCase().includes(query);
        const matchesSubject = q.subject.toLowerCase().includes(query);
        const matchesExp = q.explanation?.toLowerCase().includes(query);
        const matchesTags = (q.tags || []).some((t) => t.toLowerCase().includes(query));
        const matchesExams = (q.pastExams || []).some((e) => e.toLowerCase().includes(query));
        return matchesQ || matchesTopic || matchesSubject || matchesExp || matchesTags || matchesExams;
      }
      return true;
    });
  }, [questions, selectedSubject, selectedDifficulty, searchQuery]);

  // Handle Add Question Submit
  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formSubject.trim() || !formTopic.trim() || !formQuestion.trim()) {
      showToast('warning', 'Please fill in Subject, Topic, and Question text.');
      return;
    }

    const cleanedOptions = formOptions.map((o) => o.trim());
    if (cleanedOptions.some((o) => !o)) {
      showToast('warning', 'All 4 options must be filled.');
      return;
    }

    const correctAnswer = cleanedOptions[formCorrectIndex];
    if (!correctAnswer) {
      showToast('warning', 'Please select a valid correct option.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addQuestionToDb({
        subject: formSubject.trim(),
        topic: formTopic.trim(),
        question: formQuestion.trim(),
        options: cleanedOptions,
        correctAnswer,
        explanation: formExplanation.trim() || 'No explanation provided.',
        difficulty: (formDifficulty === 'Mixed' ? 'Medium' : formDifficulty) as 'Easy' | 'Medium' | 'Hard',
        pastExams: formPastExam.trim() ? [formPastExam.trim()] : ['User Contributed 2026'],
        tags: ['Database', formSubject.trim()],
        source: 'Candidate Contribution',
      });

      if (res.success) {
        showToast('success', 'Question successfully written to MongoDB Atlas database!');
        setIsAddModalOpen(false);
        // Reset form
        setFormTopic('');
        setFormQuestion('');
        setFormOptions(['', '', '', '']);
        setFormCorrectIndex(0);
        setFormExplanation('');
        setFormPastExam('');
        await onRefresh();
      } else {
        showToast('error', res.error || 'Failed saving question to database');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Error communicating with database');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Question
  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Are you sure you want to remove this question from MongoDB Atlas?')) {
      return;
    }
    const ok = await deleteQuestionFromDb(id);
    if (ok) {
      showToast('success', 'Question deleted from database.');
      await onRefresh();
    } else {
      showToast('error', 'Failed to delete question.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 space-y-6">
      {/* Top Banner: 100% Live Database Indicator */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0A2540] via-[#071626] to-[#0A2540] text-white p-5 sm:p-6 border border-cyan-500/20 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              100% Live Database · MongoDB Atlas Production
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <Database className="w-7 h-7 text-[#00C0F0]" />
              IT Question Bank & Database
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl">
              Every single question shown below is fetched live from your MongoDB Atlas database (Cluster0 / itprepbd).
              No hardcoded mock data. You can inspect, search, and add custom exam questions directly to the cloud cluster!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing || isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white text-xs font-semibold border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || isLoading ? 'animate-spin text-[#00C0F0]' : ''}`} />
              {isRefreshing ? 'Syncing...' : 'Sync Atlas'}
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#00A86B] to-[#00C0F0] text-white text-xs font-bold shadow-md hover:opacity-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Question to DB
            </button>
          </div>
        </div>

        {/* Database Stats Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-400">Total in DB:</span>
            <span className="ml-1.5 font-bold font-mono text-[#00C0F0] text-sm">{questions.length} Questions</span>
          </div>
          <div>
            <span className="text-slate-400">Showing:</span>
            <span className="ml-1.5 font-bold font-mono text-emerald-400 text-sm">{filteredQuestions.length} Questions</span>
          </div>
          <div>
            <span className="text-slate-400">Separate Collections:</span>
            <span className="ml-1.5 font-bold text-amber-300">8 Dedicated Tables</span>
          </div>
          <div>
            <span className="text-slate-400">Exam Selection:</span>
            <span className="ml-1.5 font-bold text-emerald-400">🎲 True Random ($sample)</span>
          </div>
        </div>

        {/* Dedicated Subject Collections Pills */}
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mr-1">Atlas Collections:</span>
          {[
            { name: 'All', col: 'questions (master)' },
            { name: 'Operating System', col: 'questions_os' },
            { name: 'Computer Network', col: 'questions_network' },
            { name: 'DBMS', col: 'questions_dbms' },
            { name: 'Data Structures & Algorithms', col: 'questions_dsa' },
            { name: 'Software Engineering & OOP', col: 'questions_swe' },
            { name: 'Web Tech & Cyber Security', col: 'questions_security' },
            { name: 'Computer Architecture', col: 'questions_architecture' },
            { name: 'Bangladesh ICT & IT Affairs', col: 'questions_bangladesh_ict' },
          ].map((item) => {
            const isSelected = selectedSubject === item.name;
            const count = item.name === 'All' ? questions.length : questions.filter(q => q.subject === item.name).length;
            return (
              <button
                key={item.col}
                type="button"
                onClick={() => setSelectedSubject(item.name)}
                className={`px-2.5 py-1 rounded-lg font-mono transition cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-[#00C0F0] text-slate-950 font-bold border-[#00C0F0]'
                    : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800 border-slate-700/80'
                }`}
              >
                <span>{item.col}</span>
                <span className={`text-[10px] px-1 rounded-sm ${isSelected ? 'bg-black/20 text-black' : 'bg-slate-800 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by question, topic, keyword, or past exam (e.g. BCNF, OSPF, RTGS)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
            />
          </div>

          {/* Subject Filter */}
          <div className="sm:w-56">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
            >
              <option value="All">All Subjects ({questions.length})</option>
              {subjectsList.map((s) => {
                const count = questions.filter((q) => q.subject === s.name).length;
                return (
                  <option key={s.id} value={s.name}>
                    {s.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div className="sm:w-36">
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {isLoading ? (
        <div className="text-center py-16 space-y-3">
          <RefreshCw className="w-8 h-8 text-[#00C0F0] animate-spin mx-auto" />
          <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm">
            Fetching questions directly from MongoDB Atlas...
          </p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Questions Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No questions matched your search criteria. Try clearing filters or click &ldquo;Add Question to DB&rdquo; to insert a new one directly into MongoDB Atlas.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedSubject('All');
              setSelectedDifficulty('All');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredQuestions.map((q, idx) => {
            const diffColor =
              q.difficulty === 'Easy'
                ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : q.difficulty === 'Hard'
                ? 'text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                : 'text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800';

            return (
              <div
                key={q.id || idx}
                className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 hover:border-cyan-300 dark:hover:border-cyan-800 transition shadow-xs"
              >
                {/* Header Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-mono font-bold text-[#0A2540] dark:text-[#00C0F0] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                      #{idx + 1} ({q.id})
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-900">
                      {q.subject}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60">
                      {q.topic}
                    </span>
                    <span className={`font-semibold px-2 py-0.5 rounded-md border ${diffColor}`}>
                      {q.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {q.pastExams && q.pastExams.length > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
                        {q.pastExams[0]}
                      </span>
                    )}
                    {q.id.startsWith('q_db_') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        title="Delete custom question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug mb-3">
                  {q.question}
                </h3>

                {/* Options Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = opt === q.correctAnswer;
                    const letter = String.fromCharCode(65 + optIdx);
                    return (
                      <div
                        key={optIdx}
                        className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                          isCorrect
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 font-semibold text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                {q.explanation && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <span className="font-bold text-[#0A2540] dark:text-[#00C0F0] block">
                      💡 Official Explanation:
                    </span>
                    <p className="leading-relaxed">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Add Question to MongoDB Atlas */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#071626] rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[#00A86B]" />
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Add Question to MongoDB Atlas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddQuestionSubmit} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subject *
                  </label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  >
                    {subjectsList.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Topic *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Subnetting, ACID, Paging"
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Question Text *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Enter the full question prompt here..."
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                />
              </div>

              {/* 4 Options */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300">
                  Options & Correct Answer Selection *
                </label>
                {formOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={formCorrectIndex === idx}
                      onChange={() => setFormCorrectIndex(idx)}
                      className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="font-bold text-slate-500 w-5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      required
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      value={opt}
                      onChange={(e) => {
                        const copy = [...formOptions];
                        copy[idx] = e.target.value;
                        setFormOptions(copy);
                      }}
                      className="flex-1 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                    />
                  </div>
                ))}
                <span className="text-[11px] text-slate-500 block">
                  Select the radio button next to the correct answer.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Explanation
                </label>
                <textarea
                  rows={2}
                  placeholder="Explain why the selected option is correct..."
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as Difficulty)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Past Exam Tag (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bangladesh Bank SO IT 2024"
                    value={formPastExam}
                    onChange={(e) => setFormPastExam(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C0F0]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#00A86B] to-[#00C0F0] text-white font-bold text-xs shadow-md hover:opacity-95 transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving to Atlas...' : 'Save to MongoDB Atlas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
