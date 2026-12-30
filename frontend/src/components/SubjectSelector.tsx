import React, { useMemo, useState, useEffect } from 'react';
import { Subject, Topic } from '../types';
import { fetchSubjectsFromDb, fetchTopicsFromDb } from '../utils/api';
import {
  Check,
  Layers,
  Cpu,
  Network,
  Database,
  Binary,
  Code,
  HardDrive,
  ShieldCheck,
  Globe,
  CheckSquare,
  Square,
  Sparkles
} from 'lucide-react';

interface SubjectSelectorProps {
  selectedSubjects: string[];
  onSubjectsChange: (subjects: string[]) => void;
  selectedTopics: string[];
  onTopicsChange: (topics: string[]) => void;
  availableSubjects?: Subject[];
  availableTopics?: Topic[];
}

const getSubjectIcon = (iconName: string) => {
  switch (iconName) {
    case 'Cpu':
      return Cpu;
    case 'Network':
      return Network;
    case 'Database':
      return Database;
    case 'Binary':
      return Binary;
    case 'Code':
      return Code;
    case 'HardDrive':
      return HardDrive;
    case 'ShieldCheck':
      return ShieldCheck;
    case 'Globe':
      return Globe;
    default:
      return Layers;
  }
};

export const SubjectSelector: React.FC<SubjectSelectorProps> = ({
  selectedSubjects,
  onSubjectsChange,
  selectedTopics,
  onTopicsChange,
  availableSubjects,
  availableTopics
}) => {
  const [internalSubjects, setInternalSubjects] = useState<Subject[]>([]);
  const [internalTopics, setInternalTopics] = useState<Topic[]>([]);

  useEffect(() => {
    if (!availableSubjects || availableSubjects.length === 0) {
      fetchSubjectsFromDb().then((subs) => {
        if (subs && subs.length > 0) setInternalSubjects(subs);
      });
    }
    if (!availableTopics || availableTopics.length === 0) {
      fetchTopicsFromDb().then((tops) => {
        if (tops && tops.length > 0) setInternalTopics(tops);
      });
    }
  }, [availableSubjects, availableTopics]);

  const subjectsList = useMemo(() => {
    if (Array.isArray(availableSubjects) && availableSubjects.length > 0) {
      return availableSubjects;
    }
    return internalSubjects;
  }, [availableSubjects, internalSubjects]);

  const topicsList = useMemo(() => {
    if (Array.isArray(availableTopics) && availableTopics.length > 0) {
      return availableTopics;
    }
    return internalTopics;
  }, [availableTopics, internalTopics]);

  const isSingle = selectedSubjects.length === 1;

  // Resolve topics for subject from dynamic database list
  const getSubjectTopics = (subjectName: string): Topic[] => {
    const subObj = subjectsList.find((s) => s.name === subjectName);
    const filtered = topicsList.filter(
      (t) =>
        t.subjectId === subObj?.id ||
        t.subjectId?.toLowerCase() === subjectName.toLowerCase() ||
        t.subjectId === subObj?.code?.toLowerCase()
    );
    return filtered;
  };

  // Toggle subject on click
  const handleToggleSubject = (subjectName: string) => {
    if (selectedSubjects.includes(subjectName)) {
      if (selectedSubjects.length > 1) {
        const next = selectedSubjects.filter((s) => s !== subjectName);
        onSubjectsChange(next);
        // If reduced to 1 subject, load its topics
        if (next.length === 1) {
          const available = getSubjectTopics(next[0]);
          onTopicsChange(available.map((t) => t.name));
        } else {
          onTopicsChange([]);
        }
      }
    } else {
      const next = [...selectedSubjects, subjectName];
      onSubjectsChange(next);
      // If now multiple, topics are hidden/cleared
      if (next.length > 1) {
        onTopicsChange([]);
      }
    }
  };

  const handleSelectAll = () => {
    onSubjectsChange(subjectsList.map((s) => s.name));
    onTopicsChange([]);
  };

  const handleSelectFirstOnly = () => {
    const first = subjectsList[0]?.name;
    if (first) {
      onSubjectsChange([first]);
      const available = getSubjectTopics(first);
      onTopicsChange(available.map((t) => t.name));
    }
  };

  // Toggle an individual topic
  const handleToggleTopic = (topicName: string) => {
    if (selectedTopics.includes(topicName)) {
      if (selectedTopics.length > 1) {
        onTopicsChange(selectedTopics.filter((t) => t !== topicName));
      }
    } else {
      onTopicsChange([...selectedTopics, topicName]);
    }
  };

  const handleSelectAllTopics = (subjectName: string) => {
    const available = getSubjectTopics(subjectName);
    onTopicsChange(available.map((t) => t.name));
  };

  return (
    <div className="space-y-3">
      {/* Header bar: Status indicator & Mode switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Recruitment Exam Subjects
            </h3>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-100/90 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
              {selectedSubjects.length} of {subjectsList.length}
            </span>
          </div>

          {isSingle ? (
            <span className="font-semibold text-[#00A86B] dark:text-[#00C0F0] text-xs sm:text-sm">
              1 Subject · Topic-level Filter Available Below
            </span>
          ) : (
            <span className="font-semibold text-cyan-700 dark:text-cyan-300 text-xs sm:text-sm">
              {selectedSubjects.length} Subjects Selected · Comprehensive Mode
            </span>
          )}
        </div>

        {/* Quick select shortcuts */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSelectAll}
            className="min-h-[34px] flex items-center gap-1.5 px-3 py-1 font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <CheckSquare className="w-4 h-4 text-[#00C0F0]" />
            <span>Select All ({subjectsList.length})</span>
          </button>
          {!isSingle && (
            <button
              type="button"
              onClick={handleSelectFirstOnly}
              className="min-h-[34px] flex items-center gap-1.5 px-3 py-1 font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Square className="w-4 h-4 text-slate-400" />
              <span>Single Mode</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Subjects Grid / List: 1-col on mobile, 2-col on md */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {subjectsList.map((subject) => {
          const isSelected = selectedSubjects.includes(subject.name);
          const isSingleSelectedSubject = isSingle && isSelected;
          const Icon = getSubjectIcon(subject.iconName);
          const availableTopics = isSingleSelectedSubject ? getSubjectTopics(subject.name) : [];

          return (
            <div
              key={subject.id}
              className={`rounded-2xl border transition-all text-left flex flex-col justify-between select-none ${
                isSelected
                  ? 'border-[#00C0F0] bg-cyan-50/70 dark:bg-cyan-950/40 dark:border-cyan-500/60 ring-1 ring-cyan-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071626] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Main Subject Clickable Header */}
              <button
                type="button"
                onClick={() => handleToggleSubject(subject.name)}
                className="w-full min-h-[50px] p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#00C0F0] to-[#00A86B] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-tight truncate">
                      {subject.name}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-5.5 h-5.5 rounded-lg flex items-center justify-center transition-all ${
                      isSelected
                        ? 'bg-[#00A86B] text-white'
                        : 'border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                  </div>
                </div>
              </button>

              {/* INLINE TOPICS: ONLY SHOWN DIRECTLY UNDER THIS SUBJECT IF IT IS THE ONLY 1 SELECTED! */}
              {isSingleSelectedSubject && (
                <div
                  className="px-3 pb-3.5 pt-2 border-t border-cyan-200/80 dark:border-cyan-900/60 space-y-2.5 animate-in fade-in duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-[#0A2540] dark:text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00A86B]" />
                      <span>Filter Topics for {subject.name}:</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectAllTopics(subject.name)}
                      className="text-xs font-bold text-[#00A86B] dark:text-[#00C0F0] hover:underline cursor-pointer"
                    >
                      Select All ({availableTopics.length})
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {availableTopics.map((topic) => {
                      const isTopicSelected = selectedTopics.includes(topic.name);
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => handleToggleTopic(topic.name)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium text-left truncate transition-colors flex items-center gap-1.5 cursor-pointer ${
                            isTopicSelected
                              ? 'bg-emerald-600 text-white font-bold shadow-xs'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isTopicSelected ? 'bg-white' : 'bg-slate-400'
                            }`}
                          />
                          <span className="truncate">{topic.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
