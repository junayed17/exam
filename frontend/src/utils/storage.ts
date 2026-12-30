import { ExamResult, UserProfile, UserStats } from '../types';

const STORAGE_KEYS = {
  HISTORY: 'proit_exam_history_v1',
  WRONG_IDS: 'proit_wrong_question_ids_v1',
  PROFILE: 'proit_user_profile_v1',
  THEME: 'proit_theme_v1'
};

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  targetExam: 'Bangladesh Bank Senior Officer (IT)',
  institutionOrOrg: '',
  avatarSeed: 'candidate',
  joinedDate: new Date().toISOString().split('T')[0]
};

// No demo results: all exams are purely dynamic from database
export const getExamHistory = (): ExamResult[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) {
      return [];
    }
    const list: ExamResult[] = JSON.parse(raw);
    const clean = Array.isArray(list) ? list.filter((r) => r && r.id && !r.id.startsWith('res-demo-')) : [];
    if (clean.length !== list.length) {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(clean));
    }
    return clean;
  } catch (e) {
    console.error('Failed reading exam history from localStorage:', e);
    return [];
  }
};

export const saveExamResult = (result: ExamResult): void => {
  try {
    const current = getExamHistory();
    const updated = [result, ...current];
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));

    // Also update wrong questions pool
    if (result.wrongQuestionIds && result.wrongQuestionIds.length > 0) {
      addWrongQuestionIds(result.wrongQuestionIds);
    }
  } catch (e) {
    console.error('Failed saving exam result:', e);
  }
};

export const deleteExamResult = (id: string): void => {
  try {
    const current = getExamHistory();
    const updated = current.filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed deleting exam result:', e);
  }
};

export const clearExamHistory = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
  } catch (e) {
    console.error('Failed clearing history:', e);
  }
};

export const getWrongQuestionIds = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WRONG_IDS);
    if (!raw) {
      const initial: string[] = [];
      localStorage.setItem(STORAGE_KEYS.WRONG_IDS, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed reading wrong question IDs:', e);
    return [];
  }
};

export const saveWrongQuestionIds = (ids: string[]): void => {
  try {
    const unique = Array.from(new Set(ids));
    localStorage.setItem(STORAGE_KEYS.WRONG_IDS, JSON.stringify(unique));
  } catch (e) {
    console.error('Failed saving wrong question IDs:', e);
  }
};

export const addWrongQuestionIds = (newIds: string[]): void => {
  try {
    const current = getWrongQuestionIds();
    const combined = Array.from(new Set([...current, ...newIds]));
    localStorage.setItem(STORAGE_KEYS.WRONG_IDS, JSON.stringify(combined));
  } catch (e) {
    console.error('Failed adding wrong question IDs:', e);
  }
};

export const removeWrongQuestionId = (id: string): void => {
  try {
    const current = getWrongQuestionIds();
    const filtered = current.filter((qid) => qid !== id);
    localStorage.setItem(STORAGE_KEYS.WRONG_IDS, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed removing wrong question ID:', e);
  }
};

export const getUserProfile = (): UserProfile => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) {
      return DEFAULT_PROFILE;
    }
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.name === 'Tanvir Hossain' || parsed.name === 'Tanvir Hasan')) {
      localStorage.removeItem(STORAGE_KEYS.PROFILE);
      return DEFAULT_PROFILE;
    }
    return parsed;
  } catch (e) {
    return DEFAULT_PROFILE;
  }
};

export const clearUserProfile = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
  } catch {}
};

export const saveUserProfile = (profile: UserProfile): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed saving user profile:', e);
  }
};

export const calculateStreak = (history: ExamResult[]): { streakDays: number; isStreakActiveToday: boolean; lastExamDate?: string } => {
  if (!history || history.length === 0) {
    return { streakDays: 0, isStreakActiveToday: false };
  }

  const timestamps = history
    .map((h) => {
      if (typeof h.timestamp === 'number' && !isNaN(h.timestamp) && h.timestamp > 0) {
        return h.timestamp;
      }
      if (h.date) {
        const parsed = new Date(h.date).getTime();
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
      return 0;
    })
    .filter((ts) => ts > 0)
    .sort((a, b) => b - a);

  if (timestamps.length === 0) {
    return { streakDays: 0, isStreakActiveToday: false };
  }

  const latestTimestamp = timestamps[0];
  const lastExamDate = new Date(latestTimestamp).toISOString().split('T')[0];
  const now = Date.now();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const isWithinLast24h = now - latestTimestamp <= ONE_DAY_MS;

  const uniqueDates = Array.from(
    new Set(timestamps.map((ts) => new Date(ts).toISOString().split('T')[0]))
  ).sort().reverse();

  const todayStr = new Date(now).toISOString().split('T')[0];
  const yesterdayStr = new Date(now - ONE_DAY_MS).toISOString().split('T')[0];

  const testedToday = uniqueDates.includes(todayStr);
  const testedYesterday = uniqueDates.includes(yesterdayStr);

  // If user hasn't tested today, not yesterday, and not within last 24h, streak is 0
  if (!testedToday && !testedYesterday && !isWithinLast24h) {
    return { streakDays: 0, isStreakActiveToday: false, lastExamDate };
  }

  let streak = 0;
  const cursor = testedToday ? new Date(now) : new Date(now - ONE_DAY_MS);

  for (let i = 0; i < 365; i++) {
    const dateStr = cursor.toISOString().split('T')[0];
    if (uniqueDates.includes(dateStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  if (streak === 0 && isWithinLast24h) {
    streak = 1;
  }

  return {
    streakDays: Math.max(1, streak),
    isStreakActiveToday: testedToday || isWithinLast24h,
    lastExamDate
  };
};

export const computeUserStats = (customHistory?: ExamResult[], dbUserFallback?: any): UserStats => {
  const history = customHistory !== undefined ? customHistory : getExamHistory();
  const wrongIds = getWrongQuestionIds();
  const streakInfo = calculateStreak(history);

  if (history.length === 0) {
    if (dbUserFallback) {
      const exams = Number(dbUserFallback.examsTaken) || 0;
      const bestScore = Number(dbUserFallback.bestScore) || 0;
      const avgAccuracy = Number(dbUserFallback.averageAccuracy) || (bestScore > 0 ? 80 : 0);
      const totalQs = Number(dbUserFallback.totalQuestions) || (exams > 0 ? exams * 20 : 0);
      const currentStreak = Number(dbUserFallback.currentStreak) || 0;
      const maxStreak = Math.max(Number(dbUserFallback.maxStreak) || 0, currentStreak);

      return {
        totalExams: exams,
        totalQuestionsAttempted: totalQs,
        totalCorrect: Math.round(totalQs * (avgAccuracy / 100)),
        totalWrong: Math.round(totalQs * ((100 - avgAccuracy) / 100)),
        totalSkipped: 0,
        averageScore: bestScore > 0 ? Math.round(bestScore * 0.85 * 10) / 10 : 0,
        averageAccuracy: avgAccuracy,
        bestScore: bestScore,
        bestAccuracy: avgAccuracy,
        totalTimeSpentSeconds: exams * 1200,
        averageTimePerQuestion: 60,
        subjectPerformance: {},
        topicPerformance: {},
        strongTopics: [],
        weakTopics: [],
        wrongQuestionsCount: wrongIds.length,
        streakDays: currentStreak,
        currentStreak,
        maxStreak,
        isStreakActiveToday: currentStreak > 0,
      };
    }

    return {
      totalExams: 0,
      totalQuestionsAttempted: 0,
      totalCorrect: 0,
      totalWrong: 0,
      totalSkipped: 0,
      averageScore: 0,
      averageAccuracy: 0,
      bestScore: 0,
      bestAccuracy: 0,
      totalTimeSpentSeconds: 0,
      averageTimePerQuestion: 0,
      subjectPerformance: {},
      topicPerformance: {},
      strongTopics: [],
      weakTopics: [],
      wrongQuestionsCount: wrongIds.length,
      streakDays: 0,
      currentStreak: 0,
      maxStreak: 0,
      isStreakActiveToday: false
    };
  }

  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalSkipped = 0;
  let totalTime = 0;
  let bestScore = 0;
  let bestAccuracy = 0;

  const subjectStats: Record<string, { attempted: number; correct: number; accuracy: number }> = {};
  const topicStats: Record<string, { subject: string; attempted: number; correct: number; accuracy: number }> = {};

  history.forEach((exam) => {
    if (!exam) return;
    totalQuestions += typeof exam.totalQuestions === 'number' ? exam.totalQuestions : 0;
    totalCorrect += typeof exam.correctCount === 'number' ? exam.correctCount : 0;
    totalWrong += typeof exam.wrongCount === 'number' ? exam.wrongCount : 0;
    totalSkipped += typeof exam.skippedCount === 'number' ? exam.skippedCount : 0;
    totalTime += typeof exam.timeTakenSeconds === 'number' ? exam.timeTakenSeconds : 0;

    const examScore = typeof exam.score === 'number' ? exam.score : 0;
    const examAcc = typeof exam.accuracy === 'number' ? exam.accuracy : 0;
    if (examScore > bestScore) bestScore = examScore;
    if (examAcc > bestAccuracy) bestAccuracy = examAcc;

    const userAnswers = (exam.userAnswers && typeof exam.userAnswers === 'object') ? exam.userAnswers : {};

    if (Array.isArray(exam.questions)) {
      exam.questions.forEach((q) => {
        if (!q || !q.id) return;
        const userAnswer = userAnswers[q.id];
        const isCorrect = userAnswer === q.correctAnswer;
        const isAttempted = userAnswer !== undefined && userAnswer !== '';

        if (isAttempted) {
          const subject = q.subject || 'General IT';
          const topic = q.topic || 'General Topic';

          // Subject stats
          if (!subjectStats[subject]) {
            subjectStats[subject] = { attempted: 0, correct: 0, accuracy: 0 };
          }
          subjectStats[subject].attempted += 1;
          if (isCorrect) subjectStats[subject].correct += 1;

          // Topic stats
          if (!topicStats[topic]) {
            topicStats[topic] = { subject, attempted: 0, correct: 0, accuracy: 0 };
          }
          topicStats[topic].attempted += 1;
          if (isCorrect) topicStats[topic].correct += 1;
        }
      });
    }
  });

  // Calculate accuracies
  Object.keys(subjectStats).forEach((sub) => {
    const s = subjectStats[sub];
    s.accuracy = s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0;
  });

  Object.keys(topicStats).forEach((top) => {
    const t = topicStats[top];
    t.accuracy = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0;
  });

  // Topics with at least 2 attempts
  const topicEntries = Object.entries(topicStats).filter(([, val]) => val.attempted >= 1);
  const strongTopics = topicEntries
    .filter(([, val]) => val.accuracy >= 75)
    .sort((a, b) => b[1].accuracy - a[1].accuracy)
    .map(([name]) => name)
    .slice(0, 4);

  const weakTopics = topicEntries
    .filter(([, val]) => val.accuracy < 70)
    .sort((a, b) => a[1].accuracy - b[1].accuracy)
    .map(([name]) => name)
    .slice(0, 4);

  const attemptedCount = totalCorrect + totalWrong;
  const avgAccuracy = attemptedCount > 0 ? Math.round((totalCorrect / attemptedCount) * 100) : 0;
  const avgScore = history.length > 0 ? Math.round((totalCorrect / history.length) * 10) / 10 : 0;
  const avgTimePerQuestion = totalQuestions > 0 ? Math.round(totalTime / totalQuestions) : 0;

  const finalExams = Math.max(history.length, Number(dbUserFallback?.examsTaken) || 0);
  const finalBestScore = Math.max(bestScore, Number(dbUserFallback?.bestScore) || 0);
  const finalTotalQuestions = Math.max(totalQuestions, Number(dbUserFallback?.totalQuestions) || 0);
  const finalCurrentStreak = Math.max(streakInfo.streakDays, Number(dbUserFallback?.currentStreak) || 0);
  const finalMaxStreak = Math.max(finalCurrentStreak, Number(dbUserFallback?.maxStreak) || 0);

  return {
    totalExams: finalExams,
    totalQuestionsAttempted: finalTotalQuestions,
    totalCorrect,
    totalWrong,
    totalSkipped,
    averageScore: avgScore || (finalBestScore > 0 ? Math.round(finalBestScore * 0.85 * 10) / 10 : 0),
    averageAccuracy: avgAccuracy || Number(dbUserFallback?.averageAccuracy) || 0,
    bestScore: finalBestScore,
    bestAccuracy: Math.max(bestAccuracy, Number(dbUserFallback?.averageAccuracy) || 0),
    totalTimeSpentSeconds: totalTime,
    averageTimePerQuestion: avgTimePerQuestion,
    subjectPerformance: subjectStats,
    topicPerformance: topicStats,
    strongTopics,
    weakTopics,
    wrongQuestionsCount: wrongIds.length,
    streakDays: finalCurrentStreak,
    currentStreak: finalCurrentStreak,
    maxStreak: finalMaxStreak,
    isStreakActiveToday: streakInfo.isStreakActiveToday || finalCurrentStreak > 0,
    lastExamDate: streakInfo.lastExamDate
  };
};

export const getTheme = (): 'light' | 'dark' => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch (e) {
    return 'light';
  }
};

export const setTheme = (theme: 'light' | 'dark'): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    console.error('Failed setting theme:', e);
  }
};
