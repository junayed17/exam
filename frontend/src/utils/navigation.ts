/**
 * Client-Side Route & Page Persistence Utility for IT Prep BD
 * Ensures browser reload (F5 / refresh) remains on the exact current page and state.
 */

export const VALID_TABS = [
  'home',
  'dashboard',
  'create',
  'scheduled',
  'exam',
  'result',
  'leaderboard',
  'history',
  'analytics',
  'profile',
  'admin',
  'question-bank',
  'practice',
] as const;

export type ValidTab = typeof VALID_TABS[number];

export interface RouteState {
  tab: string;
  section?: 'overview' | 'analytics' | 'history';
  leaderboardCategory?: 'aspirants' | 'custom_exam';
  leaderboardExamId?: string;
}

/**
 * Parses the current active route from URL hash, search query, or local storage.
 */
export function parseCurrentRoute(): RouteState {
  if (typeof window === 'undefined') {
    return { tab: 'home' };
  }

  // 1. Check window.location.hash (e.g. #leaderboard, #create, #dashboard?section=history)
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (rawHash) {
    const [pathPart, queryPart] = rawHash.split('?');
    const cleanTab = pathPart.toLowerCase().trim();
    const queryParams = new URLSearchParams(queryPart || '');

    if (VALID_TABS.includes(cleanTab as any)) {
      const state: RouteState = { tab: cleanTab };
      const sec = queryParams.get('section');
      if (sec === 'overview' || sec === 'analytics' || sec === 'history') {
        state.section = sec;
      }
      const cat = queryParams.get('category');
      if (cat === 'aspirants' || cat === 'custom_exam') {
        state.leaderboardCategory = cat;
      }
      const examId = queryParams.get('examId');
      if (examId) {
        state.leaderboardExamId = examId;
      }
      return state;
    }
  }

  // 2. Check window.location.search (e.g. ?tab=leaderboard)
  if (window.location.search) {
    const searchParams = new URLSearchParams(window.location.search);
    const tabParam = searchParams.get('tab')?.toLowerCase().trim();
    if (tabParam && VALID_TABS.includes(tabParam as any)) {
      const state: RouteState = { tab: tabParam };
      const sec = searchParams.get('section');
      if (sec === 'overview' || sec === 'analytics' || sec === 'history') {
        state.section = sec;
      }
      const cat = searchParams.get('category');
      if (cat === 'aspirants' || cat === 'custom_exam') {
        state.leaderboardCategory = cat;
      }
      const examId = searchParams.get('examId');
      if (examId) {
        state.leaderboardExamId = examId;
      }
      return state;
    }
  }

  // 3. Fallback to localStorage persistence
  try {
    const savedTab = localStorage.getItem('itprepbd_current_tab');
    if (savedTab && VALID_TABS.includes(savedTab as any)) {
      const savedSection = localStorage.getItem('itprepbd_dashboard_section') as any;
      const savedLbCat = localStorage.getItem('itprepbd_lb_category') as any;
      const savedLbExam = localStorage.getItem('itprepbd_lb_exam_id') || undefined;

      return {
        tab: savedTab,
        section: (savedSection === 'overview' || savedSection === 'analytics' || savedSection === 'history') ? savedSection : undefined,
        leaderboardCategory: (savedLbCat === 'aspirants' || savedLbCat === 'custom_exam') ? savedLbCat : undefined,
        leaderboardExamId: savedLbExam
      };
    }
  } catch {}

  return { tab: 'home' };
}

/**
 * Synchronizes the active page state into URL hash and localStorage without page reload.
 */
export function syncRouteToUrl(
  tab: string,
  section?: 'overview' | 'analytics' | 'history',
  lbCategory?: 'aspirants' | 'custom_exam',
  lbExamId?: string
) {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('itprepbd_current_tab', tab);
    if (section) localStorage.setItem('itprepbd_dashboard_section', section);
    if (lbCategory) localStorage.setItem('itprepbd_lb_category', lbCategory);
    if (lbExamId) localStorage.setItem('itprepbd_lb_exam_id', lbExamId);
  } catch {}

  let hash = `#${tab}`;
  if (tab === 'dashboard' && section && section !== 'overview') {
    hash = `#dashboard?section=${section}`;
  } else if (tab === 'leaderboard' && lbCategory === 'custom_exam' && lbExamId) {
    hash = `#leaderboard?category=custom_exam&examId=${encodeURIComponent(lbExamId)}`;
  }

  // Use replaceState to keep the address bar synchronized without generating spammy history stacks
  if (window.location.hash !== hash) {
    const newUrl = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, '', newUrl);
  }
}
