import React, { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import {
  ExamConfig,
  Question,
  ExamResult,
  UserProfile,
  UserStats,
  CustomExam
} from './types';
import {
  getExamHistory,
  saveExamResult,
  clearExamHistory,
  getUserProfile,
  saveUserProfile,
  computeUserStats,
  getTheme,
  setTheme as applyTheme,
  getWrongQuestionIds,
  removeWrongQuestionId
} from './utils/storage';
import {
  getDbStatus,
  saveResultToDb,
  saveProfileToDb,
  fetchResultsFromDb,
  fetchQuestionsFromDb,
  submitCustomExamToDb,
  fetchCustomExamByIdFromDb,
  fetchCurrentUserData,
  verifyAdminPasscode,
  DbStatusResponse
} from './utils/api';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './context/AuthContext';
import { generateExamQuestions } from './utils/examGenerator';
import { Navbar } from './components/Navbar';
import { ExamMarquee } from './components/ExamMarquee';
import { BottomNavigation } from './components/BottomNavigation';
import { HomeView } from './views/HomeView';
import { DashboardView } from './views/DashboardView';
import { CreateExamView } from './views/CreateExamView';
import { ExamScreenView } from './views/ExamScreenView';
import { playNotificationSound, playWarningSound, playSuccessSound } from './utils/soundEffects';
import { ResultView } from './views/ResultView';
import { ProfileView } from './views/ProfileView';
import { LeaderboardView } from './views/LeaderboardView';
import { PracticeView } from './views/PracticeView';
import { QuestionBankView } from './views/QuestionBankView';
import { AdminDashboardView } from './views/AdminDashboardView';
import { AuthRequiredView } from './components/AuthRequiredView';
import { Footer } from './components/Footer';
import { PricingModal } from './components/PricingModal';
import { parseCurrentRoute, syncRouteToUrl } from './utils/navigation';

export default function App() {
  const { session, status, openAuthModal, isAuthModalOpen, closeAuthModal, authModalTab } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!session?.user;

  // Initial Route parsed from URL hash, search param, or localStorage
  const initialRoute = React.useMemo(() => parseCurrentRoute(), []);

  // Theme state
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');

  // Navigation tab state: 'home' | 'dashboard' | 'create' | 'exam' | 'result' | 'leaderboard' | 'history' | 'analytics' | 'profile' | 'admin' | 'question-bank' | 'practice'
  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [dashboardSection, setDashboardSection] = useState<'overview' | 'analytics' | 'history'>(
    initialRoute.section || (initialRoute.tab === 'history' ? 'history' : initialRoute.tab === 'analytics' ? 'analytics' : 'overview')
  );
  const [isPricingModalOpen, setIsPricingModalOpen] = useState<boolean>(false);

  // Leaderboard Category and Exam Selection State
  const [leaderboardCategory, setLeaderboardCategory] = useState<'aspirants' | 'custom_exam'>(
    initialRoute.leaderboardCategory || 'aspirants'
  );
  const [leaderboardExamId, setLeaderboardExamId] = useState<string>(
    initialRoute.leaderboardExamId || ''
  );

  // Pending tab for post-login redirection (e.g. 'create' for custom exam)
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const [pendingExam, setPendingExam] = useState<CustomExam | null>(null);

  // App core state
  const [profile, setProfile] = useState<UserProfile>(getUserProfile());
  const [history, setHistory] = useState<ExamResult[]>([]);
  const [stats, setStats] = useState<UserStats>(computeUserStats());

  // Active Exam state - restored across page reloads
  const [activeConfig, setActiveConfig] = useState<ExamConfig | null>(() => {
    try {
      const saved = sessionStorage.getItem('itprepbd_active_exam_config');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [activeQuestions, setActiveQuestions] = useState<Question[]>(() => {
    try {
      const saved = sessionStorage.getItem('itprepbd_active_exam_questions');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [activeResult, setActiveResult] = useState<ExamResult | null>(() => {
    try {
      const saved = localStorage.getItem('itprepbd_active_result');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  // Live Database Questions State
  const [dbQuestions, setDbQuestions] = useState<Question[]>([]);
  const [isQuestionsLoading, setIsQuestionsLoading] = useState<boolean>(true);

  // Background Database Connectivity State
  const [dbStatus, setDbStatus] = useState<DbStatusResponse | null>(null);

  // Synchronize route to URL hash & localStorage on navigation
  useEffect(() => {
    syncRouteToUrl(currentTab, dashboardSection, leaderboardCategory, leaderboardExamId);
  }, [currentTab, dashboardSection, leaderboardCategory, leaderboardExamId]);

  // Support browser forward/back buttons and hash changes
  useEffect(() => {
    const handlePopState = () => {
      const route = parseCurrentRoute();
      if (route.tab && route.tab !== currentTab) {
        setCurrentTab(route.tab);
      }
      if (route.section && route.section !== dashboardSection) {
        setDashboardSection(route.section);
      }
      if (route.leaderboardCategory && route.leaderboardCategory !== leaderboardCategory) {
        setLeaderboardCategory(route.leaderboardCategory);
      }
      if (route.leaderboardExamId !== undefined && route.leaderboardExamId !== leaderboardExamId) {
        setLeaderboardExamId(route.leaderboardExamId || '');
      }
    };

    window.addEventListener('hashchange', handlePopState);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('hashchange', handlePopState);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [currentTab, dashboardSection, leaderboardCategory, leaderboardExamId]);

  // Track previous authentication status to detect login transition
  const prevAuthRef = React.useRef(false);

  // Forward declaration helper to start scheduled exam directly
  const handleStartScheduledExamDirectly = useCallback(async (exam: CustomExam) => {
    let examQuestions = exam.questions;
    if (!examQuestions || examQuestions.length === 0) {
      try {
        const fullExam = await fetchCustomExamByIdFromDb(exam.id);
        if (fullExam && Array.isArray(fullExam.questions) && fullExam.questions.length > 0) {
          examQuestions = fullExam.questions;
        }
      } catch (err) {
        console.warn('[App] Could not load full exam questions:', err);
      }
    }

    const config: ExamConfig = {
      examTitle: exam.title,
      questionCount: examQuestions && examQuestions.length > 0 ? examQuestions.length : exam.questionCount,
      timeMinutes: exam.timeMinutes,
      subjects: exam.subjects,
      topics: exam.topics || [],
      difficulty: 'Mixed',
      randomQuestions: false,
      randomOptions: false,
      customExamId: exam.id,
      isProctored: true,
    };

    setActiveConfig(config);
    const questionsToSet = examQuestions && examQuestions.length > 0 ? examQuestions : dbQuestions.slice(0, exam.questionCount);
    setActiveQuestions(questionsToSet);
    try {
      sessionStorage.setItem('itprepbd_active_exam_config', JSON.stringify(config));
      sessionStorage.setItem('itprepbd_active_exam_questions', JSON.stringify(questionsToSet));
    } catch {}
    setCurrentTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.success(`Exam "${exam.title}" started. Good luck!`);
  }, [dbQuestions]);

  // Unified session & profile synchronization + post-login redirection
  useEffect(() => {
    const isUserLoggedIn = status === 'authenticated' && !!session?.user;

    if (isUserLoggedIn) {
      const dbUser = session.user as any;
      const realName =
        dbUser.name ||
        dbUser.email?.split('@')[0] ||
        'Registered Candidate';

      const realProfile: UserProfile = {
        name: realName,
        targetExam: dbUser.targetExam || 'Bangladesh Bank Senior Officer (IT)',
        institutionOrOrg: dbUser.institutionOrOrg || '',
        avatarSeed: dbUser.avatarSeed || realName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        joinedDate: dbUser.createdAt ? dbUser.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
        currentStreak: dbUser.currentStreak,
        maxStreak: dbUser.maxStreak,
        streakDays: dbUser.currentStreak || dbUser.maxStreak || 0,
      };

      setProfile(realProfile);
      saveUserProfile(realProfile);

      // Immediately synchronize stats using the real MongoDB Atlas user document
      setStats(computeUserStats(history, dbUser));

      // Handle redirect after login (only when explicit action requested redirection)
      if (!prevAuthRef.current) {
        prevAuthRef.current = true;
        if (pendingExam) {
          const examToStart = pendingExam;
          setPendingExam(null);
          setCurrentTab('create');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          toast.success(`Welcome back, ${realName}! Launching your exam now...`);
          setTimeout(() => {
            handleStartScheduledExamDirectly(examToStart);
          }, 400);
        } else if (pendingTab) {
          const destination = pendingTab;
          setPendingTab(null);
          setCurrentTab(destination);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (destination === 'create') {
            toast.success(`Welcome, ${realName}! You can now participate in custom exams.`);
          } else {
            toast.success(`Welcome, ${realName}!`);
          }
        }
        // NOTE: On browser reload/refresh, neither pendingExam nor pendingTab is set,
        // so currentTab remains exactly on the reloaded page.
      }

      // Fetch user's comprehensive profile and full exam history directly from MongoDB Atlas
      fetchCurrentUserData().then((userData) => {
        if (userData && userData.success && userData.user) {
          const u = userData.user;
          const updatedProfile: UserProfile = {
            name: u.name || realName,
            targetExam: u.targetExam || realProfile.targetExam,
            institutionOrOrg: u.institutionOrOrg || realProfile.institutionOrOrg,
            avatarSeed: u.avatarSeed || realProfile.avatarSeed,
            joinedDate: u.createdAt ? u.createdAt.split('T')[0] : realProfile.joinedDate,
            currentStreak: u.currentStreak,
            maxStreak: u.maxStreak,
            streakDays: u.currentStreak || u.maxStreak || 0,
          };
          setProfile(updatedProfile);
          saveUserProfile(updatedProfile);

          const results = Array.isArray(userData.results) ? userData.results : [];
          setHistory(results);
          setStats(computeUserStats(results, u));
          try {
            localStorage.setItem('proit_exam_history_v1', JSON.stringify(results));
          } catch {}
        } else {
          // Fallback to fetchResultsFromDb
          fetchResultsFromDb(realName).then((remote) => {
            if (Array.isArray(remote)) {
              const clean = remote.filter((r) => r && r.id && !r.id.startsWith('res-demo-'));
              setHistory(clean);
              setStats(computeUserStats(clean, dbUser));
              try {
                localStorage.setItem('proit_exam_history_v1', JSON.stringify(clean));
              } catch {}
            }
          });
        }
      });
    } else if (status === 'unauthenticated') {
      prevAuthRef.current = false;
      // Clear profile and history when unauthenticated
      setProfile({
        name: '',
        targetExam: 'Bangladesh Bank Senior Officer (IT)',
        institutionOrOrg: '',
        avatarSeed: 'candidate',
        joinedDate: new Date().toISOString().split('T')[0]
      });
      setHistory([]);
      setStats(computeUserStats([]));
      try {
        localStorage.removeItem('proit_user_profile_v1');
        localStorage.removeItem('proit_exam_history_v1');
      } catch {}

      // If on a private tab, switch to home
      setCurrentTab((prev) => {
        if (['dashboard', 'exam', 'profile', 'history', 'analytics'].includes(prev)) {
          return 'home';
        }
        return prev;
      });
    }
  }, [status, session?.user, pendingTab]);

  // Load questions live from MongoDB Atlas
  const loadDbQuestions = useCallback(async () => {
    try {
      setIsQuestionsLoading(true);
      const qs = await fetchQuestionsFromDb();
      if (qs && qs.length > 0) {
        setDbQuestions(qs);
      }
    } catch (err: any) {
      console.warn('[App] Could not fetch DB questions:', err.message);
    } finally {
      setIsQuestionsLoading(false);
    }
  }, []);

  // Check MongoDB connection status
  const refreshDbStatus = useCallback(async () => {
    try {
      const statusRes = await getDbStatus();
      setDbStatus(statusRes);
      if (statusRes.connected && session?.user?.name) {
        const remoteResults = await fetchResultsFromDb(session.user.name);
        if (Array.isArray(remoteResults)) {
          const clean = remoteResults.filter((r) => r && r.id && !r.id.startsWith('res-demo-'));
          setHistory(clean);
          setStats(computeUserStats(clean));
        }
      }
    } catch {
      // Ignore background errors
    }
  }, [session?.user?.name]);

  // Private Route Navigator
  const handleNavigate = useCallback(
    (tabId: string, param?: string) => {
      if (tabId === 'pricing') {
        setIsPricingModalOpen(true);
        return;
      }

      if (tabId === 'leaderboard-custom' || tabId === 'custom-exam-leaderboard') {
        setLeaderboardCategory('custom_exam');
        if (param) {
          setLeaderboardExamId(param);
        }
        setCurrentTab('leaderboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (tabId === 'leaderboard') {
        if (param) {
          setLeaderboardCategory('custom_exam');
          setLeaderboardExamId(param);
        }
        setCurrentTab('leaderboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (tabId === 'auth') {
        openAuthModal('signin');
        return;
      }

      if (tabId === 'admin') {
        const isAdminUser =
          session?.user?.role === 'admin' ||
          session?.user?.email === 'admin@gmail.com' ||
          session?.user?.email === 'junayedahmednipun@gmail.com';

        if (isAdminUser) {
          setCurrentTab('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          Swal.fire({
            title: 'Admin Access Control 🔒',
            text: 'Enter Admin Security Passcode or sign in with an admin account:',
            input: 'password',
            inputPlaceholder: 'Enter admin passcode',
            showCancelButton: true,
            confirmButtonText: 'Unlock Admin Panel',
            confirmButtonColor: '#0A2540',
          }).then(async (res) => {
            if (res.isConfirmed && res.value) {
              const check = await verifyAdminPasscode(res.value);
              if (check.success) {
                setCurrentTab('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                toast.success('Admin Dashboard unlocked!');
              } else {
                toast.error(check.error || 'Invalid admin security key.');
              }
            }
          });
        }
        return;
      }

      if (tabId === 'auth') {
        openAuthModal('signin');
        return;
      }

      if (tabId === 'home') {
        setCurrentTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (tabId === 'history' || tabId === 'analytics') {
        const isUserLoggedIn = status === 'authenticated' && !!session?.user;
        if (!isUserLoggedIn) {
          setPendingTab('dashboard');
          setDashboardSection(tabId);
          openAuthModal('signin');
          toast.info('Please sign in to access your dashboard.');
          return;
        }
        setDashboardSection(tabId);
        setCurrentTab('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (tabId === 'dashboard') {
        setDashboardSection('overview');
        const candidateName = session?.user?.name || profile.name;
        if (candidateName) {
          fetchResultsFromDb(candidateName).then((remote) => {
            if (Array.isArray(remote) && remote.length > 0) {
              const clean = remote.filter((r) => r && r.id && !r.id.startsWith('res-demo-'));
              setHistory(clean);
              setStats(computeUserStats(clean));
            }
          });
        }
      }

      const isPrivate = ['exam', 'dashboard', 'profile'].includes(tabId);
      const isUserLoggedIn = status === 'authenticated' && !!session?.user;

      if (isPrivate && !isUserLoggedIn) {
        setPendingTab(tabId);
        openAuthModal('signin');
        toast.info('Please sign in to access this page.');
        return;
      }

      setCurrentTab(tabId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [status, session?.user, openAuthModal]
  );

  // Automatically keep stats in sync whenever history changes
  useEffect(() => {
    setStats(computeUserStats(history, session?.user));
  }, [history, session?.user]);

  // Initialize theme, data, and MongoDB status
  useEffect(() => {
    const savedTheme = getTheme();
    setThemeState(savedTheme);
    applyTheme(savedTheme);

    const initialHistory = getExamHistory();
    setHistory(initialHistory);
    setStats(computeUserStats(initialHistory));

    const userProfile = getUserProfile();
    setProfile(userProfile);

    // Load live questions from MongoDB Atlas
    loadDbQuestions();

    // Check MongoDB status & fetch live user results
    refreshDbStatus();
  }, [refreshDbStatus, loadDbQuestions]);

  // Show Toast helper using react-toastify with Audio Chimes
  const showToast = useCallback(
    (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => {
      const content = title ? `${title}: ${message}` : message;
      if (type === 'success') {
        playSuccessSound();
        toast.success(content);
      } else if (type === 'error') {
        playWarningSound();
        toast.error(content);
      } else if (type === 'warning') {
        playWarningSound();
        toast.warning(content);
      } else {
        playNotificationSound();
        toast.info(content);
      }
    },
    []
  );

  // Toggle Theme
  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setThemeState(nextTheme);
    applyTheme(nextTheme);
    toast.info(`Switched to ${nextTheme} mode.`);
  };

  // Start an Exam (uses preselected fixed questions for scheduled/custom exams, or generates from db)
  const handleStartExam = async (config: ExamConfig, preselectedQuestions?: any[]) => {
    if (!isAuthenticated) {
      setPendingTab('create');
      openAuthModal('signin');
      toast.info('Please sign in before starting an exam so your answers and score are saved to your account.');
      return;
    }

    let questionsToUse: Question[] = [];

    // 1. If explicit preselected questions passed (from scheduled exam), use them!
    if (Array.isArray(preselectedQuestions) && preselectedQuestions.length > 0) {
      questionsToUse = preselectedQuestions;
    } else if (config.customExamId) {
      // 2. If it's a scheduled exam by ID, fetch the persisted questions
      try {
        const fullExam = await fetchCustomExamByIdFromDb(config.customExamId);
        if (fullExam && Array.isArray(fullExam.questions) && fullExam.questions.length > 0) {
          questionsToUse = fullExam.questions;
        }
      } catch (err) {
        console.warn('Could not load custom exam questions:', err);
      }
    }

    // 3. Fallback: generate questions from topic/subject selection
    if (questionsToUse.length === 0) {
      const generation = generateExamQuestions(config, dbQuestions);
      if (!generation.success || generation.questions.length === 0) {
        toast.error(generation.errorMessage || 'Failed generating questions for this config.');
        return;
      }
      questionsToUse = generation.questions;
    }

    if (config.customExamId) {
      config.isProctored = true;
    }

    setActiveConfig(config);
    setActiveQuestions(questionsToUse);
    try {
      sessionStorage.setItem('itprepbd_active_exam_config', JSON.stringify(config));
      sessionStorage.setItem('itprepbd_active_exam_questions', JSON.stringify(questionsToUse));
    } catch {}
    setCurrentTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.success(`Exam started with ${questionsToUse.length} questions. Good luck!`);
  };

  // Finish an Exam & Show SweetAlert Result Popup
  const handleFinishExam = (result: ExamResult) => {
    // 1. Save result locally
    saveExamResult(result);

    // 2. Persist to MongoDB Atlas asynchronously
    const candidateName = session?.user?.name || profile.name;
    const candidateEmail = session?.user?.email || '';
    saveResultToDb({ ...result, candidateEmail }, candidateName).then((res) => {
      if (res.success) {
        refreshDbStatus();
        fetchResultsFromDb(candidateName).then((remote) => {
          if (Array.isArray(remote) && remote.length > 0) {
            setHistory(remote);
            setStats(computeUserStats(remote));
          }
        });
      }
    });

    // 2.1 If this was an official scheduled Custom Exam, submit to dedicated leaderboard
    if (result.config.customExamId) {
      submitCustomExamToDb(result.config.customExamId, {
        candidateName,
        userEmail: session?.user?.email || '',
        score: result.score,
        totalQuestions: result.totalQuestions,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        skippedCount: result.skippedCount,
        accuracy: result.accuracy,
        percentage: result.percentage,
        timeTakenSeconds: result.timeTakenSeconds,
        examTitle: result.examTitle,
      }).then((subRes) => {
        if (subRes.success && subRes.message) {
          if (subRes.eligibleForLeaderboard) {
            toast.success(subRes.message);
          } else {
            toast.info(subRes.message);
          }
        }
      });
    }

    // 3. Refresh state and persist activeResult
    const updatedHistory = getExamHistory();
    setHistory(updatedHistory);
    setStats(computeUserStats(updatedHistory));
    setActiveResult(result);
    try {
      localStorage.setItem('itprepbd_active_result', JSON.stringify(result));
      sessionStorage.removeItem('itprepbd_active_exam_config');
      sessionStorage.removeItem('itprepbd_active_exam_questions');
      sessionStorage.removeItem('itprepbd_active_exam_answers');
    } catch {}

    // 4. Show SweetAlert Result Popup Modal with audio fanfare
    const isPassed = result.percentage >= 60;
    if (result.proctorViolation) {
      playWarningSound();
    } else if (isPassed) {
      playSuccessSound();
    } else {
      playNotificationSound();
    }
    Swal.fire({
      title: isPassed ? 'Exam Passed! 🎉' : 'Exam Completed! 📝',
      html: `
        <div style="text-align: center; font-family: inherit;">
          <div style="font-size: 32px; font-weight: 900; color: ${isPassed ? '#10b981' : '#2563eb'}; margin: 6px 0;">
            ${result.score} <span style="font-size: 18px; font-weight: 600; color: #94a3b8;">/ ${result.totalQuestions}</span>
          </div>
          <div style="font-size: 13px; font-weight: 700; color: #475569; margin-bottom: 12px;">
            Score: <span style="color: ${isPassed ? '#10b981' : '#2563eb'}">${result.percentage}%</span> · Accuracy: ${result.accuracy}%
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; margin-bottom: 12px; font-size: 11px;">
            <div style="background: #ecfdf5; color: #047857; padding: 6px; border-radius: 8px; font-weight: bold;">
              ✓ Correct<br/><span style="font-size: 15px;">${result.correctCount}</span>
            </div>
            <div style="background: #fef2f2; color: #b91c1c; padding: 6px; border-radius: 8px; font-weight: bold;">
              ✕ Wrong<br/><span style="font-size: 15px;">${result.wrongCount}</span>
            </div>
            <div style="background: #f1f5f9; color: #475569; padding: 6px; border-radius: 8px; font-weight: bold;">
              ⚪ Skipped<br/><span style="font-size: 15px;">${result.skippedCount}</span>
            </div>
          </div>
          <div style="font-size: 11px; color: #64748b; font-weight: 500;">
            ⏱ Time Taken: ${Math.floor(result.timeTakenSeconds / 60)}m ${result.timeTakenSeconds % 60}s
          </div>
        </div>
      `,
      icon: isPassed ? 'success' : 'info',
      showCloseButton: true,
      showCancelButton: true,
      confirmButtonText: 'Review Questions 📝',
      cancelButtonText: 'Go Back',
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#64748b',
      reverseButtons: true,
      allowOutsideClick: false
    }).then((choice) => {
      if (choice.isConfirmed) {
        // User wants to review the exam
        setCurrentTab('result');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // Otherwise take them back to custom exam page
        setCurrentTab('create');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  // Retake current exam
  const handleRetakeExam = () => {
    if (activeConfig) {
      handleStartExam(activeConfig);
    } else if (activeResult?.config) {
      handleStartExam(activeResult.config);
    } else {
      setCurrentTab('create');
    }
  };

  // Update profile
  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    saveUserProfile(updatedProfile);
    setProfile(updatedProfile);
    saveProfileToDb(updatedProfile).then(() => {
      refreshDbStatus();
    });
  };

  // Reset all local app data
  const handleResetAllData = () => {
    clearExamHistory();
    setHistory([]);
    setStats(computeUserStats());
    toast.info('All exam history has been reset.');
    setCurrentTab('dashboard');
  };

  // Clear only exam history
  const handleClearHistoryOnly = () => {
    clearExamHistory();
    setHistory([]);
    setStats(computeUserStats());
    toast.info('Exam history cleared.');
  };

  // Select an exam from history to review
  const handleSelectExamFromHistory = (exam: ExamResult) => {
    setActiveResult(exam);
    try {
      localStorage.setItem('itprepbd_active_result', JSON.stringify(exam));
    } catch {}
    setCurrentTab('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-150">
      {/* React-Toastify Container */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover
        theme={theme}
      />

      {/* Top Navbar & Marquee Fixed Header */}
      {currentTab !== 'exam' && (
        <>
          <header className="fixed top-0 left-0 right-0 z-50 w-full bg-white dark:bg-[#071626] border-b border-cyan-100 dark:border-slate-800/80 shadow-sm">
            <Navbar
              currentTab={currentTab}
              onNavigate={handleNavigate}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              profile={profile}
              stats={stats}
              onOpenPricing={() => setIsPricingModalOpen(true)}
            />
            <ExamMarquee
              onNavigate={handleNavigate}
              onSelectExam={(exam) => {
                setPendingExam(exam);
                handleNavigate('create');
              }}
            />
          </header>
          {/* Top spacer to preserve layout flow beneath fixed header */}
          <div className="h-[90px] sm:h-[98px] shrink-0" aria-hidden="true" />
        </>
      )}

      {/* Main View Router */}
      <div className={`flex-1 ${currentTab === 'exam' ? 'pb-0' : 'pb-16 md:pb-6'}`}>
        {currentTab === 'home' && (
          <HomeView
            onOpenLogin={() => {
              setPendingTab('dashboard');
              openAuthModal('signin');
            }}
            onOpenSignup={() => {
              setPendingTab('dashboard');
              openAuthModal('signup');
            }}
            onNavigate={handleNavigate}
            onStartExamPrompt={(exam) => {
              if (exam) {
                setPendingExam(exam);
              }
              setPendingTab('create');
              openAuthModal('signin');
              toast.info('Please sign in or create an account to start your mock test.');
            }}
          />
        )}

        {currentTab === 'dashboard' && (
          isAuthenticated ? (
            <DashboardView
              stats={stats}
              profile={profile}
              recentExams={history}
              history={history}
              onClearHistory={handleClearHistoryOnly}
              onStartPresetExam={handleStartExam}
              onNavigate={handleNavigate}
              onViewResult={handleSelectExamFromHistory}
              initialSection={dashboardSection}
            />
          ) : (
            <HomeView
              onOpenLogin={() => {
                setPendingTab('dashboard');
                openAuthModal('signin');
              }}
              onOpenSignup={() => {
                setPendingTab('dashboard');
                openAuthModal('signup');
              }}
              onNavigate={handleNavigate}
              onStartExamPrompt={(exam) => {
                if (exam) {
                  setPendingExam(exam);
                }
                setPendingTab('create');
                openAuthModal('signin');
                toast.info('Please sign in or create an account to start your mock test.');
              }}
            />
          )
        )}

        {(currentTab === 'scheduled' || currentTab === 'create') && (
          <CreateExamView
            initialMode="scheduled"
            initialCustomExam={pendingExam}
            onStartExam={handleStartExam}
            showToast={showToast}
            isAuthenticated={isAuthenticated}
            onOpenPricing={() => setIsPricingModalOpen(true)}
            onNavigate={handleNavigate}
            onPromptLoginForExam={(exam) => {
              if (exam) {
                setPendingExam(exam);
              }
              setPendingTab('create');
              openAuthModal('signin');
              toast.info('Please sign in to participate. You will be automatically redirected to your test after sign-in!');
            }}
          />
        )}

        {currentTab === 'exam' && activeConfig && activeQuestions.length > 0 && (
          <ExamScreenView
            config={activeConfig}
            questions={activeQuestions}
            onFinishExam={handleFinishExam}
            onExitExam={() => {
              try {
                sessionStorage.removeItem('itprepbd_active_remaining_seconds');
                sessionStorage.removeItem('itprepbd_active_exam_answers');
                sessionStorage.removeItem('itprepbd_active_exam_config');
                sessionStorage.removeItem('itprepbd_active_exam_questions');
              } catch {}
              setActiveConfig(null);
              setActiveQuestions([]);
              setCurrentTab('create');
              toast.info('Exam session exited.');
            }}
            showToast={showToast}
          />
        )}

        {currentTab === 'result' && activeResult && (
          <ResultView
            result={activeResult}
            onRetakeExam={handleRetakeExam}
            onCreateNewExam={() => {
              handleNavigate('create');
            }}
            onGoHome={() => {
              handleNavigate(isAuthenticated ? 'dashboard' : 'create');
            }}
            onViewLeaderboard={(customExamId) => {
              handleNavigate('leaderboard-custom', customExamId || activeResult?.config?.customExamId);
            }}
            candidateName={session?.user?.name || profile.name}
          />
        )}

        {currentTab === 'leaderboard' && (
          <LeaderboardView
            profile={profile}
            stats={stats}
            history={history}
            initialCategory={leaderboardCategory}
            initialExamId={leaderboardExamId}
            onStartExam={() => {
              handleNavigate('create');
            }}
          />
        )}

        {(currentTab === 'history' || currentTab === 'analytics') && (
          isAuthenticated ? (
            <DashboardView
              stats={stats}
              profile={profile}
              recentExams={history}
              history={history}
              onClearHistory={handleClearHistoryOnly}
              onStartPresetExam={handleStartExam}
              onNavigate={handleNavigate}
              onViewResult={handleSelectExamFromHistory}
              initialSection={currentTab === 'history' ? 'history' : 'analytics'}
            />
          ) : (
            <AuthRequiredView
              targetTabName="Candidate Dashboard"
              onOpenLogin={() => {
                setPendingTab('dashboard');
                openAuthModal('signin');
              }}
              onOpenSignup={() => {
                setPendingTab('dashboard');
                openAuthModal('signup');
              }}
              onNavigatePublic={handleNavigate}
            />
          )
        )}

        {currentTab === 'question-bank' && (
          <QuestionBankView
            questions={dbQuestions}
            isLoading={isQuestionsLoading}
            onRefresh={loadDbQuestions}
            showToast={showToast}
          />
        )}

        {currentTab === 'practice' && (
          <PracticeView
            wrongQuestionIds={getWrongQuestionIds()}
            onRemoveWrongId={(id) => {
              removeWrongQuestionId(id);
              toast.info('Question removed from wrong answers list.');
            }}
            showToast={showToast}
            onCreateExam={() => {
              handleNavigate('create');
            }}
            questionsPool={dbQuestions}
          />
        )}

        {currentTab === 'profile' && (
          isAuthenticated ? (
            <ProfileView
              profile={profile}
              stats={stats}
              onUpdateProfile={handleUpdateProfile}
              onResetAllData={handleResetAllData}
              showToast={showToast}
            />
          ) : (
            <AuthRequiredView
              targetTabName="Candidate Profile"
              onOpenLogin={() => {
                setPendingTab('profile');
                openAuthModal('signin');
              }}
              onOpenSignup={() => {
                setPendingTab('profile');
                openAuthModal('signup');
              }}
              onNavigatePublic={handleNavigate}
            />
          )
        )}

        {currentTab === 'admin' && (
          <AdminDashboardView
            showToast={showToast}
            onNavigate={handleNavigate}
          />
        )}
      </div>

      {/* Platform Global Footer (Hidden during active exam) */}
      {currentTab !== 'exam' && (
        <Footer
          onNavigate={handleNavigate}
          onOpenLogin={() => openAuthModal('signin')}
        />
      )}

      {/* Mobile Bottom Navigation (Hidden during active exam) */}
      {currentTab !== 'exam' && (
        <BottomNavigation
          currentTab={currentTab}
          onNavigate={handleNavigate}
        />
      )}

      {/* NextAuth Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        defaultTab={authModalTab}
      />

      {/* Subscription Offers & Pricing Modal */}
      <PricingModal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
      />
    </div>
  );
}
