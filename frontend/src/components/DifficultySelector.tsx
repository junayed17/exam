import React from 'react';
import { Difficulty } from '../types';
import { Zap, ShieldAlert, Award, Sparkles } from 'lucide-react';

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (val: Difficulty) => void;
}

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({ value, onChange }) => {
  const options: { id: Difficulty; label: string; desc: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'Mixed', label: 'Mixed', desc: 'Real exam blend (Easy, Med, Hard)', icon: Sparkles },
    { id: 'Easy', label: 'Easy', desc: 'Core fundamentals & direct definitions', icon: Zap },
    { id: 'Medium', label: 'Medium', desc: 'Standard job exam standard', icon: Award },
    { id: 'Hard', label: 'Hard', desc: 'In-depth conceptual edge cases', icon: ShieldAlert }
  ];

  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-slate-900 dark:text-white">
        Difficulty Level
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {options.map((opt) => {
          const isSelected = value === opt.id;
          const Icon = opt.icon;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`p-3 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon
                  className={`w-4 h-4 ${
                    isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
                  }`}
                />
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {opt.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {opt.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
