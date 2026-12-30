import axios, { AxiosInstance } from 'axios';
import { ExamResult, Question, UserProfile, AuthUser, AuthSession, Subject, Topic, CustomExam, CustomExamSubmission, CustomExamLeaderboardEntry, AdminUser, SubscriptionPlan, PromoCode } from '../types';

export interface DbStatusResponse {
  connected: boolean;
  status?: string;
  atlasConnected: boolean;
  isConnecting?: boolean;
  error?: string | null;
  lastError?: string | null;
  lastErrorType?: 'AUTH_FAILED' | 'WHITELIST_NEEDED' | 'UNKNOWN' | null;
  requiresWhitelist?: boolean;
  maskedUri?: string;
  dbName: string;
  cluster: string;
  engine?: string;
  lastConnectedAt: string | null;
  stats: {
    questionsCount: number;
    resultsCount: number;
    profilesCount: number;
    leaderboardCount: number;
    usersCount?: number;
  };
  registeredUsers?: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    targetExam: string;
  }>;
  authGuide?: {
    title: string;
    reason: string;
    steps: string[];
  };
  whitelistGuide?: {
    title: string;
    reason: string;
    steps: string[];
  };
  ipNotice?: string | null;
}

export interface LeaderboardItem {
  id?: string;
  _id?: string;
  candidateName: string;
  targetExam: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  examsCount: number;
  badge: string;
  avatarSeed: string;
  streakDays?: number;
}

// Base URL for standalone backend deployment (configurable via VITE_API_BASE_URL or NEXT_PUBLIC_API_BASE_URL)
export const API_BASE_URL: string = (
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? (import.meta.env.VITE_API_BASE_URL as string).replace(/\/+$/, '')
    : (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_BASE_URL
        ? (process.env.NEXT_PUBLIC_API_BASE_URL as string).replace(/\/+$/, '')
        : '')
);

const AUTH_TOKEN_KEY = 'itprepbd_auth_token';

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getStoredAuthToken();
  const headers: Record<string, string> = { ...extra };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  try {
    const cached = typeof window !== 'undefined' ? localStorage.getItem('itprepbd_cached_user') : null;
    if (cached) {
      const u = JSON.parse(cached);
      if (u?.email) {
        headers['x-user-email'] = u.email;
        if (u.role === 'admin' || u.isSuperAdmin) {
          headers['x-admin-email'] = u.email;
        }
      }
    }
  } catch {}
  return headers;
}

// Dedicated Axios client instance with token interceptor and request headers
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredAuthToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Axios-backed fetch adapter ensuring every API request in the app uses Axios underneath
const axiosFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input.toString();
  const method = (init?.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {};

  if (init?.headers) {
    if (init.headers instanceof Headers) {
      init.headers.forEach((v, k) => { headers[k] = v; });
    } else if (Array.isArray(init.headers)) {
      init.headers.forEach(([k, v]) => { headers[k] = v; });
    } else {
      Object.assign(headers, init.headers);
    }
  }

  let data: any = undefined;
  if (init?.body) {
    if (typeof init.body === 'string') {
      try {
        data = JSON.parse(init.body);
      } catch {
        data = init.body;
      }
    } else {
      data = init.body;
    }
  }

  try {
    const res = await apiClient.request({
      url,
      method,
      headers,
      data,
      validateStatus: () => true, // Don't throw on 4xx/5xx so caller receives Response
    });

    const responseBody = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    return new Response(responseBody, {
      status: res.status,
      statusText: res.statusText || '',
      headers: new Headers(res.headers as any),
    });
  } catch (err: any) {
    // Fallback to fetch if axios encounters network setup issue
    const targetUrl = url.startsWith('/api') && API_BASE_URL ? `${API_BASE_URL}${url}` : url;
    return window.fetch(targetUrl, init);
  }
};

const fetch = axiosFetch;


// 1. Check MongoDB Status
export async function getDbStatus(): Promise<DbStatusResponse> {
  try {
    const res = await fetch('/api/db-status');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    return {
      connected: true,
      atlasConnected: false,
      isConnecting: false,
      error: err.message || 'Cannot reach API server',
      dbName: 'itprepbd',
      cluster: 'cluster0.dcfetpx.mongodb.net',
      lastConnectedAt: null,
      stats: {
        questionsCount: 0,
        resultsCount: 0,
        profilesCount: 0,
        leaderboardCount: 0,
        usersCount: 0,
      },
      ipNotice: null,
    };
  }
}

// 2. Re-test MongoDB Connection
export async function retryDbConnection(uri?: string): Promise<{
  success: boolean;
  connected: boolean;
  atlasConnected: boolean;
  error: string | null;
  synced?: any;
}> {
  try {
    const res = await fetch('/api/db-connect', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(uri ? { uri } : {}),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      connected: true,
      atlasConnected: false,
      error: err.message,
    };
  }
}

// 2.1 Push & Sync all local records to MongoDB Atlas
export async function syncAllToAtlasApi(): Promise<{
  success: boolean;
  message?: string;
  synced?: {
    syncedUsers: number;
    syncedQuestions: number;
    syncedResults: number;
    syncedProfiles: number;
    syncedLeaderboard: number;
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/db-sync-atlas', {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return { success: false, error: err.message || 'Sync failed' };
  }
}

// 3. Save Exam Result to MongoDB Atlas
export async function saveResultToDb(result: ExamResult, candidateName?: string): Promise<{ success: boolean; source: string; data?: any }> {
  try {
    let email = '';
    try {
      const cached = typeof window !== 'undefined' ? localStorage.getItem('itprepbd_cached_user') : null;
      if (cached) {
        email = JSON.parse(cached)?.email || '';
      }
    } catch {}

    const payload = {
      ...result,
      candidateName: candidateName || 'Anonymous Candidate',
      candidateEmail: result.candidateEmail || email || '',
    };

    const res = await fetch('/api/results', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.warn('[API] Could not save to remote MongoDB, kept in local device storage:', err.message);
    return { success: false, source: 'local' };
  }
}

// 4. Fetch Exam Results from MongoDB
export async function fetchResultsFromDb(candidateName?: string): Promise<ExamResult[]> {
  try {
    let email = '';
    try {
      const cached = typeof window !== 'undefined' ? localStorage.getItem('itprepbd_cached_user') : null;
      if (cached) {
        email = JSON.parse(cached)?.email || '';
      }
    } catch {}

    const params = new URLSearchParams();
    if (candidateName) params.set('candidateName', candidateName);
    if (email) params.set('candidateEmail', email);

    const url = `/api/results${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, { headers: authHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data.success && Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.data)) return data.data;
    return [];
  } catch {
    return [];
  }
}

// 5. Delete Result from MongoDB
export async function deleteResultFromDb(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/results/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

// 6. Fetch Questions from MongoDB
export async function fetchQuestionsFromDb(subject?: string, search?: string): Promise<Question[]> {
  try {
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (search) params.set('search', search);
    const url = `/api/questions${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.success && Array.isArray(data.data) ? data.data : [];
  } catch {
    return [];
  }
}

// 6.1 Add New Question Directly to MongoDB Database
export async function addQuestionToDb(question: Partial<Question>): Promise<{ success: boolean; data?: Question; error?: string }> {
  try {
    const res = await fetch('/api/questions', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(question),
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || `HTTP ${res.status}` };
    }
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed connecting to database' };
  }
}

// 6.2 Delete Question from MongoDB Database
export async function deleteQuestionFromDb(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/questions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// 7. Save Profile to MongoDB
export async function saveProfileToDb(profile: UserProfile): Promise<boolean> {
  try {
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// 8. Fetch Leaderboard from MongoDB
export async function fetchLeaderboardFromDb(): Promise<LeaderboardItem[]> {
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data.success && Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.data)) return data.data;
    return [];
  } catch {
    return [];
  }
}

// 8.1 Fetch comprehensive logged-in user profile & results from MongoDB Atlas
export async function fetchCurrentUserData(): Promise<{
  success: boolean;
  user?: any;
  results?: ExamResult[];
}> {
  try {
    const res = await fetch('/api/user/me', { headers: authHeaders() });
    if (!res.ok) return { success: false };
    return await res.json();
  } catch {
    return { success: false };
  }
}

// 9. Sync offline records to MongoDB Atlas
export async function syncOfflineDataToDb(results: ExamResult[], profile: UserProfile): Promise<{ success: boolean; syncedResultsCount: number }> {
  try {
    const res = await fetch('/api/sync-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ results, profile }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    return { success: false, syncedResultsCount: 0 };
  }
}

// -----------------------------------------------------------------------------
// NextAuth-Compatible Client Helper Functions
// NextAuth Sign In with Credentials
// NextAuth Sign In with Credentials
export async function signIn(
  credentials: { email: string; password: string }
): Promise<{ success: boolean; user?: AuthUser; token?: string; error?: string; requiresVerification?: boolean; email?: string }> {
  try {
    const res = await fetch('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Login failed. Please check credentials.',
        requiresVerification: Boolean(data.requiresVerification),
        email: data.email || credentials.email,
      };
    }
    if (data.token) {
      setStoredAuthToken(data.token);
    }
    return { success: true, user: data.user, token: data.token };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unable to connect to server.' };
  }
}

// Env-backed 1-click Demo Sign In (no passwords stored in frontend code)
export async function demoSignIn(
  account: 'admin' | 'candidate'
): Promise<{ success: boolean; user?: AuthUser; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/demo-signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Demo login is unavailable. Please sign in manually.',
      };
    }
    if (data.token) {
      setStoredAuthToken(data.token);
    }
    return { success: true, user: data.user, token: data.token };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unable to connect to server.' };
  }
}

// Server-side Admin Passcode Verification
export async function verifyAdminPasscode(
  passcode: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/verify-admin-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Invalid admin security key.' };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unable to connect to server.' };
  }
}

// NextAuth Sign Up (Register with 1-Time Verification)
export async function signUp(
  payload: { name: string; email: string; password: string; targetExam?: string; institutionOrOrg?: string }
): Promise<{ success: boolean; user?: AuthUser; token?: string; error?: string; requiresVerification?: boolean; message?: string; verificationUrl?: string }> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Registration failed. Please try again.' };
    }
    if (data.token) {
      setStoredAuthToken(data.token);
    }
    return {
      success: true,
      user: data.user,
      token: data.token,
      requiresVerification: Boolean(data.requiresVerification),
      message: data.message,
      verificationUrl: data.verificationUrl,
    };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unable to connect to server.' };
  }
}

// Resend Verification Link
export async function resendVerificationEmail(
  email: string
): Promise<{ success: boolean; message?: string; error?: string; verificationUrl?: string }> {
  try {
    const res = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Failed to resend verification email.' };
    }
    return { success: true, message: data.message, verificationUrl: data.verificationUrl };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unable to connect to server.' };
  }
}

// NextAuth getSession()
export async function getSession(): Promise<AuthSession | null> {
  try {
    const token = getStoredAuthToken();
    if (!token) return null;

    const res = await fetch('/api/auth/session', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.user) {
      return {
        user: data.user,
        expires: data.expires || '',
        token,
      };
    }
    return null;
  } catch {
    return null;
  }
}

// NextAuth Sign Out
export async function signOut(): Promise<boolean> {
  try {
    setStoredAuthToken(null);
    await fetch('/api/auth/signout', { method: 'POST' }).catch(() => {});
    return true;
  } catch {
    setStoredAuthToken(null);
    return true;
  }
}

// -----------------------------------------------------------------------------
// Subjects & Topics Management
// -----------------------------------------------------------------------------
export async function fetchSubjectsFromDb(): Promise<Subject[]> {
  try {
    const res = await fetch('/api/subjects');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const remoteSubs: Subject[] = Array.isArray(data)
      ? data
      : (data.success && Array.isArray(data.data) ? data.data : (Array.isArray(data.data) ? data.data : []));
    return remoteSubs;
  } catch {
    return [];
  }
}

export async function createSubjectInDb(payload: {
  name: string;
  code?: string;
  description?: string;
  iconName?: string;
  color?: string;
}): Promise<{ success: boolean; data?: Subject; error?: string }> {
  try {
    const res = await fetch('/api/subjects', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchTopicsFromDb(subjectId?: string): Promise<Topic[]> {
  try {
    const url = subjectId ? `/api/topics?subjectId=${encodeURIComponent(subjectId)}` : '/api/topics';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const remoteTopics: Topic[] = Array.isArray(data)
      ? data
      : (data.success && Array.isArray(data.data) ? data.data : (Array.isArray(data.data) ? data.data : []));
    if (subjectId) {
      return remoteTopics.filter(
        (t) =>
          t.subjectId === subjectId ||
          t.subjectId?.toLowerCase() === subjectId.toLowerCase()
      );
    }
    return remoteTopics;
  } catch {
    return [];
  }
}

export async function createTopicInDb(payload: {
  subjectId: string;
  name: string;
  description?: string;
}): Promise<{ success: boolean; data?: Topic; error?: string }> {
  try {
    const res = await fetch('/api/topics', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -----------------------------------------------------------------------------
// Scheduled Custom Exams API
// -----------------------------------------------------------------------------
export async function fetchCustomExamsFromDb(audience?: 'all' | 'paid' | 'free'): Promise<CustomExam[]> {
  try {
    const query = audience && audience !== 'all' ? `?audience=${encodeURIComponent(audience)}` : '';
    const res = await fetch(`/api/custom-exams${query}`, { headers: authHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data.success && Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.data)) return data.data;
    return [];
  } catch {
    return [];
  }
}

export async function fetchCustomExamByIdFromDb(id: string): Promise<CustomExam | null> {
  try {
    const res = await fetch(`/api/custom-exams/${encodeURIComponent(id)}`, { headers: authHeaders() });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data && typeof data === 'object') {
      if (data.success && data.data) return data.data;
      if (data.data) return data.data;
      if (data.id) return data;
    }
    return null;
  } catch (err: any) {
    throw err;
  }
}

export async function createCustomExamInDb(payload: {
  title: string;
  description?: string;
  subjects: string[];
  topics?: string[];
  questionCount: number;
  timeMinutes: number;
  startTime: string;
  endTime: string;
  negativeMarking?: number;
  totalMarks?: number;
  passingMarks?: number;
  accessType?: 'all' | 'paid_only';
  isPaidOnly?: boolean;
  createdBy?: string;
}): Promise<{ success: boolean; data?: CustomExam; error?: string }> {
  try {
    const res = await fetch('/api/custom-exams', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data || data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchCustomExamLeaderboardFromDb(id: string): Promise<CustomExamLeaderboardEntry[]> {
  try {
    const res = await fetch(`/api/custom-exams/${encodeURIComponent(id)}/leaderboard`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.success && Array.isArray(data.data) ? data.data : [];
  } catch {
    return [];
  }
}

export async function submitCustomExamToDb(
  id: string,
  payload: {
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
    examTitle?: string;
  }
): Promise<{
  success: boolean;
  eligibleForLeaderboard?: boolean;
  isFirstAttempt?: boolean;
  isWithinSchedule?: boolean;
  attemptNumber?: number;
  message?: string;
  data?: CustomExamSubmission;
  error?: string;
}> {
  try {
    const token = getStoredAuthToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`/api/custom-exams/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return data;
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateSubjectInDb(
  id: string,
  payload: Partial<Subject>
): Promise<{ success: boolean; data?: Subject; error?: string }> {
  try {
    const res = await fetch(`/api/subjects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteSubjectInDb(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateTopicInDb(
  id: string,
  payload: Partial<Topic>
): Promise<{ success: boolean; data?: Topic; error?: string }> {
  try {
    const res = await fetch(`/api/topics/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteTopicInDb(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/topics/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateCustomExamInDb(
  id: string,
  payload: Partial<CustomExam>
): Promise<{ success: boolean; data?: CustomExam; error?: string }> {
  try {
    const res = await fetch(`/api/custom-exams/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteCustomExamInDb(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/custom-exams/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -----------------------------------------------------------------------------
// Admin User Management API Helpers
// -----------------------------------------------------------------------------

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  try {
    const res = await fetch('/api/admin/users', {
      headers: authHeaders(),
    });
    const data = await res.json();
    if (Array.isArray(data.users)) return data.users;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const list = Object.values(data).find((v) => Array.isArray(v));
      if (Array.isArray(list)) return list;
    }
    return [];
  } catch (err: any) {
    console.warn('Failed to fetch admin users:', err);
    return [];
  }
}

export async function updateAdminUser(
  id: string,
  payload: Partial<AdminUser> & { restrictionDurationHours?: number; adminEmail?: string }
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, user: data.user };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function restrictAdminUser(
  id: string,
  durationHours: number,
  reason: string
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}/restrict`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ durationHours, reason }),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, user: data.user };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function activateAdminUser(
  id: string
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}/activate`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, user: data.user };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteAdminUser(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -----------------------------------------------------------------------------
// Subscriptions & Course Offers API Client
// -----------------------------------------------------------------------------

export async function fetchSubscriptions(onlyPublished: boolean = false): Promise<SubscriptionPlan[]> {
  try {
    const url = onlyPublished ? '/api/subscriptions?published=true' : '/api/subscriptions';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err: any) {
    console.warn('[API] Could not fetch subscriptions:', err.message);
    return [];
  }
}

export async function createSubscription(plan: Partial<SubscriptionPlan>): Promise<{ success: boolean; data?: SubscriptionPlan; error?: string }> {
  try {
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(plan),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updateSubscription(id: string, updates: Partial<SubscriptionPlan>): Promise<{ success: boolean; data?: SubscriptionPlan; error?: string }> {
  try {
    const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function toggleSubscriptionPublish(id: string, isPublished?: boolean): Promise<{ success: boolean; isPublished?: boolean; data?: SubscriptionPlan; error?: string }> {
  try {
    const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}/publish`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ isPublished }),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, isPublished: data.isPublished, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteSubscription(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// -----------------------------------------------------------------------------
// Promo Codes API Client
// -----------------------------------------------------------------------------

export async function fetchPromoCodes(): Promise<PromoCode[]> {
  try {
    const res = await fetch('/api/promo-codes', {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err: any) {
    console.warn('[API] Could not fetch promo codes:', err.message);
    return [];
  }
}

export async function createPromoCode(promo: Partial<PromoCode>): Promise<{ success: boolean; data?: PromoCode; error?: string }> {
  try {
    const res = await fetch('/api/promo-codes', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(promo),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updatePromoCode(id: string, updates: Partial<PromoCode>): Promise<{ success: boolean; data?: PromoCode; error?: string }> {
  try {
    const res = await fetch(`/api/promo-codes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true, data: data.data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deletePromoCode(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/promo-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error || `HTTP ${res.status}` };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function validatePromoCode(
  code: string,
  planPrice: number
): Promise<{
  valid: boolean;
  code: string;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  discountAmount: number;
  finalPrice: number;
  message: string;
  promo?: PromoCode;
}> {
  try {
    const res = await fetch('/api/promo-codes/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, planPrice }),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      finalPrice: planPrice,
      message: err.message || 'নেটওয়ার্ক ত্রুটি। পুনরায় চেষ্টা করুন।'
    };
  }
}

// -----------------------------------------------------------------------------
// Data Retention & 1-Week Guest Cleanup Client
// -----------------------------------------------------------------------------

export async function fetchDataRetentionStats(): Promise<{
  retentionPolicyDays: number;
  totalResults: number;
  olderThanRetentionWindow: number;
  policyNotice: string;
}> {
  try {
    const res = await fetch('/api/admin/data-retention-stats', {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return {
      retentionPolicyDays: 7,
      totalResults: 0,
      olderThanRetentionWindow: 0,
      policyNotice: '৭ দিনের রোলিং ফ্রি ডেটা রিটেনশন উইন্ডো সক্রিয়।'
    };
  }
}

export async function purgeOldGuestData(days = 7): Promise<{
  success: boolean;
  purgedCount: number;
  remainingCount: number;
  cutoffDate: string;
  message: string;
}> {
  try {
    const res = await fetch('/api/admin/purge-guest-data', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ days }),
    });
    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      purgedCount: 0,
      remainingCount: 0,
      cutoffDate: new Date().toISOString(),
      message: err.message || 'ক্লিনআপ প্রসেস ব্যর্থ হয়েছে।'
    };
  }
}

// -----------------------------------------------------------------------------
// Streak System API Helpers (100% Dynamic MongoDB Atlas)
// -----------------------------------------------------------------------------

export async function fetchStreakChampionFromDb(): Promise<{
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
} | null> {
  try {
    const res = await fetch('/api/streak-champion');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.champion || null;
  } catch (err) {
    console.warn('[Streak API] Failed to fetch streak champion:', err);
    return null;
  }
}

export async function fetchUserStreak(email?: string): Promise<{
  success: boolean;
  currentStreak: number;
  maxStreak: number;
  isStreakMaster: boolean;
  lastActiveDate: string;
  streakMilestones?: number[];
  badge?: string;
}> {
  try {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    const res = await fetch(`/api/user/streak${query}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    return {
      success: false,
      currentStreak: 0,
      maxStreak: 0,
      isStreakMaster: false,
      lastActiveDate: '',
    };
  }
}

export async function recordUserStreakHeartbeat(email?: string): Promise<{
  success: boolean;
  currentStreak: number;
  maxStreak: number;
  isStreakMaster: boolean;
  lastActiveDate: string;
  badge?: string;
}> {
  try {
    const res = await fetch('/api/user/streak', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    return {
      success: false,
      currentStreak: 0,
      maxStreak: 0,
      isStreakMaster: false,
      lastActiveDate: '',
    };
  }
}



