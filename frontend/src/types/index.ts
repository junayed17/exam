export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Mixed';

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  iconName: string;
  color: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  description?: string;
}

export interface Question {
  id: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags?: string[];
  source?: string;
  pastExams?: string[];
}

export interface ExamConfig {
  questionCount: number;
  timeMinutes: number;
  subjects: string[];
  topics: string[];
  difficulty: Difficulty;
  randomQuestions: boolean;
  randomOptions: boolean;
  examTitle?: string;
  customExamId?: string;
  isProctored?: boolean;
}

export interface ExamResult {
  id: string;
  examTitle: string;
  date: string;
  timestamp: number;
  config: ExamConfig;
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracy: number;
  percentage: number;
  timeTakenSeconds: number;
  questions: Question[];
  userAnswers: Record<string, string>;
  markedForReview: Record<string, boolean>;
  wrongQuestionIds: string[];
  candidateName?: string;
  candidateEmail?: string;
  proctorViolation?: boolean;
  proctorViolationReason?: string;
}

export interface UserProfile {
  name: string;
  targetExam: string;
  institutionOrOrg?: string;
  avatarSeed: string;
  joinedDate: string;
  streakDays?: number;
  currentStreak?: number;
  maxStreak?: number;
  isStreakMaster?: boolean;
}

export interface StreakChampion {
  id?: string;
  name: string;
  targetExam: string;
  institutionOrOrg?: string;
  avatarSeed: string;
  currentStreak: number;
  maxStreak: number;
  examsTaken: number;
  bestScore: number;
  badge: string;
  isStreakMaster: boolean;
}

export interface UserStats {
  totalExams: number;
  totalQuestionsAttempted: number;
  totalCorrect: number;
  totalWrong: number;
  totalSkipped: number;
  averageScore: number;
  averageAccuracy: number;
  bestScore: number;
  bestAccuracy: number;
  totalTimeSpentSeconds: number;
  averageTimePerQuestion: number;
  subjectPerformance: Record<string, { attempted: number; correct: number; accuracy: number }>;
  topicPerformance: Record<string, { subject: string; attempted: number; correct: number; accuracy: number }>;
  strongTopics: string[];
  weakTopics: string[];
  wrongQuestionsCount: number;
  streakDays: number;
  currentStreak?: number;
  maxStreak?: number;
  isStreakActiveToday: boolean;
  lastExamDate?: string;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
}

export type UserRole = 'admin' | 'candidate' | 'user';
export type UserStatus = 'active' | 'disabled' | 'restricted';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  restrictedUntil?: string | null;
  restrictionReason?: string;
  disabledReason?: string;
  notes?: string;
  targetExam?: string;
  institutionOrOrg?: string;
  avatarSeed?: string;
  image?: string;
  examsTaken?: number;
  bestScore?: number;
  averageAccuracy?: number;
  isPaidStudent?: boolean;
  subscriptionPlanTitle?: string;
  subscriptionExpiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
  isSuperAdmin?: boolean;
  currentStreak?: number;
  maxStreak?: number;
  badge?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  targetExam?: string;
  institutionOrOrg?: string;
  avatarSeed?: string;
  role?: UserRole | string;
  status?: UserStatus;
  restrictedUntil?: string | null;
  restrictionReason?: string;
  image?: string;
  isSuperAdmin?: boolean;
  isPaidStudent?: boolean;
  subscriptionPlanTitle?: string;
  subscriptionExpiresAt?: string;
  currentStreak?: number;
  maxStreak?: number;
  badge?: string;
}

export interface AuthSession {
  user: AuthUser;
  expires: string;
  token?: string;
}

export interface CustomExam {
  id: string;
  title: string;
  description: string;
  subjects: string[];
  topics?: string[];
  questionCount: number;
  timeMinutes: number;
  startTime: string; // ISO string e.g. "2026-10-12T10:00:00.000Z"
  endTime: string;   // ISO string e.g. "2026-10-12T12:00:00.000Z"
  negativeMarking: number;
  totalMarks: number;
  passingMarks?: number;
  questionIds?: string[];
  questions?: Question[];
  status?: 'upcoming' | 'live' | 'completed';
  createdBy?: string;
  createdAt: string;
  participantsCount?: number;
  accessType?: 'all' | 'paid_only'; // 'paid_only' = exclusive for paid/subscribed students
  isPaidOnly?: boolean;             // helper boolean
}

export interface CustomExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  candidateName: string;
  userEmail?: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracy: number;
  percentage: number;
  timeTakenSeconds: number;
  attemptNumber: number;
  isFirstAttempt: boolean;
  isWithinSchedule: boolean;
  eligibleForLeaderboard: boolean;
  submittedAt: string;
  timestamp: number;
}

export interface CustomExamLeaderboardEntry {
  rank: number;
  candidateName: string;
  userEmail?: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTakenSeconds: number;
  submittedAt: string;
  isFirstAttempt: boolean;
  isWithinSchedule: boolean;
  eligibleForLeaderboard: boolean;
  badge?: string;
}

export interface SubscriptionPlan {
  id: string;
  title: string;
  description: string;
  tag?: string; // e.g. "জনপ্রিয় (Most Popular)", "ঈদ স্পেশাল", "বেস্ট ভ্যালু"
  regularPrice: number; // e.g. 499
  offerPrice: number; // e.g. 249 (0 for free)
  durationDays: number; // 30, 90, 365, etc.
  durationLabel: string; // e.g. "১ মাস (30 Days)", "৩ মাস", "লাইফটাইম"
  examLimit: number; // 0 for unlimited, or e.g. 20 (daily limit)
  features: string[];
  isPublished: boolean; // true = visible to candidates, false = hidden/draft
  badgeColor?: 'cyan' | 'emerald' | 'purple' | 'amber' | 'rose';
  courseLink?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCode {
  id: string;
  code: string; // uppercase code e.g. "ITPREP50"
  discountType: 'percentage' | 'fixed'; // '%' or '৳'
  discountValue: number; // e.g. 50 (50%) or 100 (৳100)
  minOrderAmount?: number;
  maxDiscount?: number;
  validUntil: string; // ISO date or YYYY-MM-DD
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}
