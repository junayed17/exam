import React from 'react';
import { Home, LayoutDashboard, FileQuestion, Trophy, Clock, User, BookOpen, Database, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface BottomNavProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
}

export const BottomNavigation: React.FC<BottomNavProps> = ({
  currentTab,
  onNavigate
}) => {
  const { session, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!session?.user;

  // Toggle for temporarily hiding Practice & Question Bank
  const HIDE_PRACTICE_AND_QUESTION_BANK = true;

  const authenticatedTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'create', label: 'Custom Exam', icon: FileQuestion },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  const rawGuestTabs = [
    { id: 'practice', label: 'Practice', icon: BookOpen },
    { id: 'create', label: 'Custom Exam', icon: FileQuestion },
    { id: 'question-bank', label: 'Question Bank', icon: Database },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'auth', label: 'Sign In', icon: LogIn }
  ];

  const guestTabs = HIDE_PRACTICE_AND_QUESTION_BANK
    ? [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'create', label: 'Custom Exam', icon: FileQuestion },
        { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
        { id: 'auth', label: 'Sign In', icon: LogIn }
      ]
    : rawGuestTabs;

  const tabs = isAuthenticated ? authenticatedTabs : guestTabs;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#071626]/95 backdrop-blur-md border-t border-cyan-100 dark:border-slate-800 pb-safe shadow-xl">
      <div className={`grid ${tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} items-center h-16 max-w-lg mx-auto px-2`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id || (tab.id === 'create' && (currentTab === 'exam' || currentTab === 'scheduled'));

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`min-h-[50px] flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                isActive
                  ? 'text-[#00A86B] dark:text-[#00C0F0] font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-[#0A2540] dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5.5 h-5.5 transition-transform ${isActive ? 'scale-115 stroke-[2.5]' : 'stroke-[1.8]'}`} />
              <span className="text-xs mt-1 tracking-tight truncate w-full text-center px-0.5 font-semibold">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-1 w-2 h-2 rounded-full bg-[#00A86B] dark:bg-[#00C0F0] shadow-xs" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
