import React, { useState, useEffect, useMemo } from 'react';
import { Question, Topic } from '../types';
import { fetchTopicsFromDb } from '../utils/api';
import { Check, CheckSquare, Square, Lock, Sparkles } from 'lucide-react';

interface TopicSelectorProps {
  singleSubjectName: string | null;
  selectedTopics: string[];
  onChange: (topics: string[]) => void;
  isMultipleSubjects: boolean;
  selectedSubjectsCount?: number;
  questionsPool?: Question[];
  availableTopics?: Topic[];
}

export const TopicSelector: React.FC<TopicSelectorProps> = ({
  singleSubjectName,
  selectedTopics,
  onChange,
  isMultipleSubjects,
  selectedSubjectsCount = 1,
  questionsPool = [],
  availableTopics
}) => {
  const [internalTopics, setInternalTopics] = useState<Topic[]>([]);

  useEffect(() => {
    if (!availableTopics || availableTopics.length === 0) {
      fetchTopicsFromDb().then((tops) => {
        if (tops && tops.length > 0) setInternalTopics(tops);
      });
    }
  }, [availableTopics]);

  // If multiple subjects are selected, show compact 1-line note
  if (isMultipleSubjects) {
    return (
      <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Multi-subject mode: Topic selection is disabled.
          </span>
        </div>
        <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
          Questions will be drawn across all {selectedSubjectsCount} subjects
        </span>
      </div>
    );
  }

  if (!singleSubjectName) {
    return null;
  }

  const allTopics = availableTopics && availableTopics.length > 0 ? availableTopics : internalTopics;
  const filteredTopics = allTopics.filter(
    (t) =>
      t.subjectId?.toLowerCase() === singleSubjectName.toLowerCase() ||
      t.name.toLowerCase().includes(singleSubjectName.toLowerCase())
  );

  // Question counts per topic from live database questions pool
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const pool = questionsPool || [];
    pool
      .filter((q) => q.subject.toLowerCase() === singleSubjectName.toLowerCase())
      .forEach((q) => {
        counts[q.topic] = (counts[q.topic] || 0) + 1;
      });
    return counts;
  }, [singleSubjectName, questionsPool]);

  const toggleTopic = (topicName: string) => {
    if (selectedTopics.includes(topicName)) {
      if (selectedTopics.length > 1) {
        onChange(selectedTopics.filter((t) => t !== topicName));
      }
    } else {
      onChange([...selectedTopics, topicName]);
    }
  };

  const handleSelectAll = () => {
    onChange(filteredTopics.map((t) => t.name));
  };

  const handleClearAll = () => {
    if (filteredTopics.length > 0) {
      onChange([filteredTopics[0].name]);
    }
  };

  const allSelected = filteredTopics.length > 0 && filteredTopics.every((t) => selectedTopics.includes(t.name));

  return (
    <div className="space-y-2.5 p-3.5 sm:p-4 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/50 animate-in fade-in duration-200">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Topics for {singleSubjectName}:
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            ({selectedTopics.length}/{filteredTopics.length} selected)
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={allSelected ? handleClearAll : handleSelectAll}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 text-[11px]"
          >
            {allSelected ? 'Select 1st Only' : 'Select All Topics'}
          </button>
        </div>
      </div>

      {/* Compact Chips Grid for Topics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {filteredTopics.map((topic) => {
          const isSelected = selectedTopics.includes(topic.name);
          const count = topicCounts[topic.name] || 0;

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => toggleTopic(topic.name)}
              className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 select-none ${
                isSelected
                  ? 'border-blue-500 bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500/30 shadow-xs'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <div
                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span className="font-semibold text-xs truncate">
                  {topic.name}
                </span>
              </div>

              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                {count}Q
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
