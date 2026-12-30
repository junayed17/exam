import React, { useState, useEffect, useMemo } from 'react';
import Swal from 'sweetalert2';
import { Subject, Topic, Question, CustomExam, CustomExamLeaderboardEntry, AdminUser, UserRole, SubscriptionPlan, PromoCode } from '../types';
import { useAuth } from '../context/AuthContext';
import { ExamCountdown } from '../components/ExamCountdown';
import {
  fetchSubjectsFromDb,
  createSubjectInDb,
  updateSubjectInDb,
  deleteSubjectInDb,
  fetchTopicsFromDb,
  createTopicInDb,
  updateTopicInDb,
  deleteTopicInDb,
  addQuestionToDb,
  fetchCustomExamsFromDb,
  createCustomExamInDb,
  updateCustomExamInDb,
  deleteCustomExamInDb,
  fetchCustomExamLeaderboardFromDb,
  fetchQuestionsFromDb,
  fetchAdminUsers,
  updateAdminUser,
  restrictAdminUser,
  activateAdminUser,
  deleteAdminUser,
  fetchSubscriptions,
  createSubscription,
  updateSubscription,
  toggleSubscriptionPublish,
  deleteSubscription,
  fetchPromoCodes,
  createPromoCode,
  updatePromoCode,
  deletePromoCode,
  validatePromoCode,
  fetchDataRetentionStats,
  purgeOldGuestData
} from '../utils/api';
import {
  ShieldAlert,
  PlusCircle,
  BookOpen,
  Layers,
  HelpCircle,
  Calendar,
  Clock,
  Trophy,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Users,
  Award,
  ChevronRight,
  Filter,
  Lock,
  Sparkles,
  CheckSquare,
  Square,
  Pencil,
  Trash2,
  X,
  Save,
  ShieldCheck,
  UserCheck,
  UserX,
  Ban,
  Timer,
  Check,
  AlertTriangle,
  Shield,
  UserCog,
  Mail,
  GraduationCap,
  Crown,
  Tag,
  Eye,
  EyeOff,
  Percent,
  Gift,
  ToggleLeft,
  ToggleRight,
  Database,
  Globe
} from 'lucide-react';

function toDatetimeLocal(isoOrDateStr: string): string {
  try {
    const d = new Date(isoOrDateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

interface AdminDashboardViewProps {
  showToast: (type: 'info' | 'success' | 'warning' | 'error', message: string, title?: string) => void;
  onNavigate?: (tab: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ showToast, onNavigate }) => {
  const { user: currentAuthUser } = useAuth();
  const isCurrentUserSuperAdmin =
    currentAuthUser?.isSuperAdmin === true ||
    currentAuthUser?.role === 'admin' ||
    currentAuthUser?.email?.toLowerCase() === 'junayedahmednipun@gmail.com' ||
    currentAuthUser?.email?.toLowerCase() === 'admin@gmail.com' ||
    currentAuthUser?.email?.toLowerCase() === 'junaidahmmed17@gmail.com' ||
    currentAuthUser?.id === 'usr_junayed_admin' ||
    !currentAuthUser;

  const [activeTab, setActiveTab] = useState<'custom_exams' | 'questions' | 'subjects_topics' | 'leaderboards' | 'users' | 'subscriptions'>('custom_exams');

  // Core Data
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [customExams, setCustomExams] = useState<CustomExam[]>([]);
  const [dbQuestions, setDbQuestions] = useState<Question[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingUsers, setIsLoadingUsers] = useState<boolean>(false);

  // --- Subscriptions, Promo Codes & Retention State ---
  const [subscriptions, setSubscriptions] = useState<SubscriptionPlan[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [retentionStats, setRetentionStats] = useState<{
    retentionPolicyDays: number;
    totalResults: number;
    olderThanRetentionWindow: number;
    policyNotice: string;
  } | null>(null);
  const [isPurgingData, setIsPurgingData] = useState<boolean>(false);

  // Offer Modal / Form State
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<SubscriptionPlan | null>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerTag, setOfferTag] = useState('সবচেয়ে জনপ্রিয়');
  const [offerRegularPrice, setOfferRegularPrice] = useState<number>(499);
  const [offerOfferPrice, setOfferOfferPrice] = useState<number>(249);
  const [offerDurationDays, setOfferDurationDays] = useState<number>(30);
  const [offerDurationLabel, setOfferDurationLabel] = useState('১ মাস (30 Days)');
  const [offerExamLimit, setOfferExamLimit] = useState<number>(0); // 0 = unlimited
  const [offerFeaturesText, setOfferFeaturesText] = useState('');
  const [offerIsPublished, setOfferIsPublished] = useState(true);
  const [offerBadgeColor, setOfferBadgeColor] = useState<'cyan' | 'emerald' | 'purple' | 'amber' | 'rose'>('cyan');
  const [offerCourseLink, setOfferCourseLink] = useState('');
  const [isSavingOffer, setIsSavingOffer] = useState(false);

  // Promo Code Modal / Form State
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);
  const [promoCodeStr, setPromoCodeStr] = useState('');
  const [promoDiscountType, setPromoDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [promoDiscountValue, setPromoDiscountValue] = useState<number>(20);
  const [promoValidUntil, setPromoValidUntil] = useState('2027-12-31');
  const [promoUsageLimit, setPromoUsageLimit] = useState<number>(500);
  const [promoNotes, setPromoNotes] = useState('');
  const [promoIsActive, setPromoIsActive] = useState(true);
  const [isSavingPromo, setIsSavingPromo] = useState(false);

  // Promo Simulator State
  const [simSelectedPlanId, setSimSelectedPlanId] = useState('');
  const [simPromoCodeInput, setSimPromoCodeInput] = useState('ITPREP50');
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // --- User Management Filter & Modal States ---
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'admin' | 'candidate'>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'restricted' | 'disabled'>('all');

  // Restrict User Modal
  const [selectedUserForRestrict, setSelectedUserForRestrict] = useState<AdminUser | null>(null);
  const [restrictDurationHours, setRestrictDurationHours] = useState<number>(24);
  const [restrictCustomDate, setRestrictCustomDate] = useState<string>('');
  const [restrictReason, setRestrictReason] = useState<string>('Suspicious test behavior / violation of exam integrity');
  const [isRestrictingUser, setIsRestrictingUser] = useState<boolean>(false);

  // Disable User Modal
  const [selectedUserForDisable, setSelectedUserForDisable] = useState<AdminUser | null>(null);
  const [disableReason, setDisableReason] = useState<string>('Account deactivated due to policy violations');
  const [isDisablingUser, setIsDisablingUser] = useState<boolean>(false);

  // Edit User Modal
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<AdminUser | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserTargetExam, setEditUserTargetExam] = useState('');
  const [editUserOrg, setEditUserOrg] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('candidate');
  const [editUserNotes, setEditUserNotes] = useState('');
  const [isSavingUserEdit, setIsSavingUserEdit] = useState(false);

  // --- Form States ---
  // 1. Subject Form
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');
  const [newSubColor, setNewSubColor] = useState('cyan');
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);

  // 2. Topic Form
  const [topicSelectedSubject, setTopicSelectedSubject] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');
  const [isSubmittingTopic, setIsSubmittingTopic] = useState(false);

  // 3. Question Form
  const [qSubject, setQSubject] = useState('');
  const [qTopic, setQTopic] = useState('');
  const [qQuestion, setQQuestion] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrectIndex, setQCorrectIndex] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExplanation, setQExplanation] = useState('');
  const [qDifficulty, setQDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [qTags, setQTags] = useState('BPSC, Banking IT');
  const [isSubmittingQ, setIsSubmittingQ] = useState(false);

  // 4. Custom Exam Form
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examSubjects, setExamSubjects] = useState<string[]>([]);
  const [examTopics, setExamTopics] = useState<string[]>([]);
  const [examQCount, setExamQCount] = useState<number>(20);
  const [examTimeMins, setExamTimeMins] = useState<number>(20);
  const [examStartTime, setExamStartTime] = useState('');
  const [examEndTime, setExamEndTime] = useState('');
  const [examNegativeMarking, setExamNegativeMarking] = useState<number>(0.25);
  const [examAccessType, setExamAccessType] = useState<'all' | 'paid_only'>('all');
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);

  // --- Edit & Delete States ---
  // 1. Edit Exam Modal State
  const [editingExam, setEditingExam] = useState<CustomExam | null>(null);
  const [editExamTitle, setEditExamTitle] = useState('');
  const [editExamDesc, setEditExamDesc] = useState('');
  const [editExamSubjects, setEditExamSubjects] = useState<string[]>([]);
  const [editExamTopics, setEditExamTopics] = useState<string[]>([]);
  const [editExamQCount, setEditExamQCount] = useState<number>(20);
  const [editExamTimeMins, setEditExamTimeMins] = useState<number>(20);
  const [editExamStartTime, setEditExamStartTime] = useState('');
  const [editExamEndTime, setEditExamEndTime] = useState('');
  const [editExamNegativeMarking, setEditExamNegativeMarking] = useState<number>(0.25);
  const [editExamAccessType, setEditExamAccessType] = useState<'all' | 'paid_only'>('all');
  const [isSavingExam, setIsSavingExam] = useState(false);

  // 2. Edit Subject Modal State
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editSubName, setEditSubName] = useState('');
  const [editSubCode, setEditSubCode] = useState('');
  const [editSubDesc, setEditSubDesc] = useState('');
  const [editSubColor, setEditSubColor] = useState('cyan');
  const [isSavingSub, setIsSavingSub] = useState(false);

  // 3. Edit Topic Modal State
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicSubjectId, setEditTopicSubjectId] = useState('');
  const [editTopicDesc, setEditTopicDesc] = useState('');
  const [isSavingTopic, setIsSavingTopic] = useState(false);

  // Search & Filter in Subjects & Topics Management
  const [topicSubjectFilter, setTopicSubjectFilter] = useState('all');
  const [topicSearchTerm, setTopicSearchTerm] = useState('');
  const [subjectSearchTerm, setSubjectSearchTerm] = useState('');

  // Filter topics for scheduled exam single-subject mode
  const availableTopicsForScheduledExam = useMemo(() => {
    if (examSubjects.length !== 1) return [];
    const singleSub = examSubjects[0];
    const subObj = subjects.find((s) => s.name === singleSub);
    const filtered = topics.filter(
      (t) =>
        t.subjectId === subObj?.id ||
        t.subjectId?.toLowerCase() === singleSub.toLowerCase() ||
        t.subjectId === subObj?.code?.toLowerCase()
    );
    if (filtered.length > 0) return filtered;
    // Fallback from db questions
    const qTopics = Array.from(
      new Set(
        dbQuestions
          .filter((q) => q.subject.toLowerCase() === singleSub.toLowerCase())
          .map((q) => q.topic)
      )
    );
    if (qTopics.length > 0) {
      return qTopics.map((name, i) => ({ id: `top_${i}`, subjectId: singleSub, name, description: '' }));
    }
    return [
      { id: 'top_1', subjectId: singleSub, name: 'Core Principles & Fundamentals', description: '' },
      { id: 'top_2', subjectId: singleSub, name: 'Advanced Concepts & Applications', description: '' },
    ];
  }, [examSubjects, subjects, topics, dbQuestions]);

  // When examSubjects changes:
  useEffect(() => {
    if (examSubjects.length === 1) {
      const topicNames = availableTopicsForScheduledExam.map((t) => t.name);
      setExamTopics(topicNames);
    } else {
      setExamTopics([]);
    }
  }, [examSubjects.length, availableTopicsForScheduledExam]);

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const matchesSub =
        topicSubjectFilter === 'all' ||
        t.subjectId === topicSubjectFilter ||
        t.subjectId.toLowerCase() === topicSubjectFilter.toLowerCase();
      const matchesSearch =
        !topicSearchTerm.trim() ||
        t.name.toLowerCase().includes(topicSearchTerm.toLowerCase()) ||
        (t.description && t.description.toLowerCase().includes(topicSearchTerm.toLowerCase()));
      return matchesSub && matchesSearch;
    });
  }, [topics, topicSubjectFilter, topicSearchTerm]);

  const filteredSubjects = useMemo(() => {
    if (!subjectSearchTerm.trim()) return subjects;
    const term = subjectSearchTerm.toLowerCase();
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        (s.code && s.code.toLowerCase().includes(term)) ||
        (s.description && s.description.toLowerCase().includes(term))
    );
  }, [subjects, subjectSearchTerm]);

  // 5. Leaderboard Modal / Viewer
  const [selectedExamForLb, setSelectedExamForLb] = useState<CustomExam | null>(null);
  const [examLeaderboard, setExamLeaderboard] = useState<CustomExamLeaderboardEntry[]>([]);
  const [isLoadingLb, setIsLoadingLb] = useState(false);

  // User loading helper
  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const uList = await fetchAdminUsers();
      setUsers(uList);
    } catch (err: any) {
      console.warn('Error loading users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Initial load
  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [subs, tops, exams, qs, userList, planList, promos, retention] = await Promise.all([
        fetchSubjectsFromDb(),
        fetchTopicsFromDb(),
        fetchCustomExamsFromDb(),
        fetchQuestionsFromDb(),
        fetchAdminUsers(),
        fetchSubscriptions(),
        fetchPromoCodes(),
        fetchDataRetentionStats(),
      ]);

      setSubjects(subs);
      setTopics(tops);
      setCustomExams(exams);
      setDbQuestions(qs);
      setUsers(userList);
      setSubscriptions(planList);
      setPromoCodes(promos);
      setRetentionStats(retention);

      if (planList.length > 0 && !simSelectedPlanId) {
        setSimSelectedPlanId(planList[0].id);
      }

      if (subs.length > 0 && !topicSelectedSubject) {
        setTopicSelectedSubject(subs[0].name);
      }
      if (subs.length > 0 && !qSubject) {
        setQSubject(subs[0].name);
      }
      if (subs.length > 0 && examSubjects.length === 0) {
        setExamSubjects([subs[0].name]);
      }
    } catch (err: any) {
      console.warn('Error loading admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSubscriptions = async () => {
    try {
      const [plans, promos, retention] = await Promise.all([
        fetchSubscriptions(),
        fetchPromoCodes(),
        fetchDataRetentionStats(),
      ]);
      setSubscriptions(plans);
      setPromoCodes(promos);
      setRetentionStats(retention);
      if (plans.length > 0 && !simSelectedPlanId) {
        setSimSelectedPlanId(plans[0].id);
      }
    } catch (err: any) {
      console.warn('Error loading subscriptions/promos:', err);
    }
  };

  // 1. Offer Create / Edit / Delete Handlers
  const handleOpenCreateOffer = () => {
    setEditingOffer(null);
    setOfferTitle('');
    setOfferDesc('');
    setOfferTag('সবচেয়ে জনপ্রিয়');
    setOfferRegularPrice(499);
    setOfferOfferPrice(249);
    setOfferDurationDays(30);
    setOfferDurationLabel('১ মাস (30 Days)');
    setOfferExamLimit(0);
    setOfferFeaturesText(
      'সকল ব্যাংক ও সরকারি আইটি বিষয়ের আনলিমিটেড মক টেস্ট\nবিগত বছরের প্রশ্নভিত্তিক চ্যাপ্টার ও টপিক টেস্ট\nস্মার্ট প্রোক্টর সিকিউরিটি ও নেগেটিভ মার্কিং\nলাইভ মেধা তালিকা ও লিডারবোর্ড র‍্যাঙ্কিং\nPDF প্রিন্ট ও সেভ সুবিধা'
    );
    setOfferIsPublished(true);
    setOfferBadgeColor('cyan');
    setOfferCourseLink('');
    setIsOfferModalOpen(true);
  };

  const handleOpenEditOffer = (plan: SubscriptionPlan) => {
    setEditingOffer(plan);
    setOfferTitle(plan.title);
    setOfferDesc(plan.description);
    setOfferTag(plan.tag || '');
    setOfferRegularPrice(plan.regularPrice);
    setOfferOfferPrice(plan.offerPrice);
    setOfferDurationDays(plan.durationDays);
    setOfferDurationLabel(plan.durationLabel);
    setOfferExamLimit(plan.examLimit || 0);
    setOfferFeaturesText(Array.isArray(plan.features) ? plan.features.join('\n') : '');
    setOfferIsPublished(plan.isPublished);
    setOfferBadgeColor((plan.badgeColor as any) || 'cyan');
    setOfferCourseLink(plan.courseLink || '');
    setIsOfferModalOpen(true);
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) {
      showToast('warning', 'প্যাকেজের শিরোনাম প্রদান করুন');
      return;
    }
    setIsSavingOffer(true);
    try {
      const features = offerFeaturesText
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean);

      const payload: Partial<SubscriptionPlan> = {
        title: offerTitle.trim(),
        description: offerDesc.trim(),
        tag: offerTag.trim(),
        regularPrice: Number(offerRegularPrice) || 0,
        offerPrice: Number(offerOfferPrice) || 0,
        durationDays: Number(offerDurationDays) || 30,
        durationLabel: offerDurationLabel.trim() || `${offerDurationDays} দিন`,
        examLimit: Number(offerExamLimit) || 0,
        features,
        isPublished: offerIsPublished,
        badgeColor: offerBadgeColor,
        courseLink: offerCourseLink.trim(),
      };

      if (editingOffer) {
        const res = await updateSubscription(editingOffer.id, payload);
        if (!res.success) throw new Error(res.error || 'Failed to update plan');
        showToast('success', `প্যাকেজ '${offerTitle}' আপডেট করা হয়েছে।`);
      } else {
        const res = await createSubscription(payload);
        if (!res.success) throw new Error(res.error || 'Failed to create plan');
        showToast('success', `নতুন প্যাকেজ '${offerTitle}' সফলভাবে যোগ করা হয়েছে।`);
      }

      setIsOfferModalOpen(false);
      setEditingOffer(null);
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setIsSavingOffer(false);
    }
  };

  const handleTogglePublishOffer = async (plan: SubscriptionPlan) => {
    try {
      const nextStatus = !plan.isPublished;
      const res = await toggleSubscriptionPublish(plan.id, nextStatus);
      if (!res.success) throw new Error(res.error || 'Failed to toggle status');
      showToast(
        'success',
        nextStatus
          ? `প্যাকেজ '${plan.title}' লাইভ পাবলিশ করা হয়েছে! প্রার্থীরা এখন এটি দেখতে পাবেন।`
          : `প্যাকেজ '${plan.title}' হাইড করা হয়েছে (প্রার্থীদের কাছে দৃশ্যমান নয়)।`
      );
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleDeleteOffer = async (plan: SubscriptionPlan) => {
    const confirm = await Swal.fire({
      title: 'প্যাকেজ মুছে ফেলবেন?',
      html: `আপনি কি নিশ্চিতভাবে <b>${plan.title}</b> প্যাকেজটি ডিলিট করতে চান?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'হ্যাঁ, ডিলিট করুন',
      confirmButtonColor: '#e11d48',
      cancelButtonText: 'বাতিল',
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await deleteSubscription(plan.id);
      if (!res.success) throw new Error(res.error || 'Failed to delete plan');
      showToast('success', `প্যাকেজ '${plan.title}' মুছে ফেলা হয়েছে।`);
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  // 2. Promo Code Handlers
  const handleOpenCreatePromo = () => {
    setEditingPromo(null);
    setPromoCodeStr('');
    setPromoDiscountType('percentage');
    setPromoDiscountValue(20);
    setPromoValidUntil('2027-12-31');
    setPromoUsageLimit(500);
    setPromoNotes('');
    setPromoIsActive(true);
    setIsPromoModalOpen(true);
  };

  const handleOpenEditPromo = (promo: PromoCode) => {
    setEditingPromo(promo);
    setPromoCodeStr(promo.code);
    setPromoDiscountType(promo.discountType);
    setPromoDiscountValue(promo.discountValue);
    setPromoValidUntil(promo.validUntil || '2027-12-31');
    setPromoUsageLimit(promo.usageLimit || 100);
    setPromoNotes(promo.notes || '');
    setPromoIsActive(promo.isActive);
    setIsPromoModalOpen(true);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeStr.trim()) {
      showToast('warning', 'প্রোমো কোড নাম প্রদান করুন');
      return;
    }
    setIsSavingPromo(true);
    try {
      const payload: Partial<PromoCode> = {
        code: promoCodeStr.trim().toUpperCase(),
        discountType: promoDiscountType,
        discountValue: Number(promoDiscountValue) || 10,
        validUntil: promoValidUntil,
        usageLimit: Number(promoUsageLimit) || 100,
        notes: promoNotes.trim(),
        isActive: promoIsActive,
      };

      if (editingPromo) {
        const res = await updatePromoCode(editingPromo.id, payload);
        if (!res.success) throw new Error(res.error || 'Failed to update promo');
        showToast('success', `প্রোমো কোড '${payload.code}' আপডেট করা হয়েছে।`);
      } else {
        const res = await createPromoCode(payload);
        if (!res.success) throw new Error(res.error || 'Failed to create promo');
        showToast('success', `নতুন প্রোমো কোড '${payload.code}' যোগ করা হয়েছে।`);
      }

      setIsPromoModalOpen(false);
      setEditingPromo(null);
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setIsSavingPromo(false);
    }
  };

  const handleTogglePromoActive = async (promo: PromoCode) => {
    try {
      const res = await updatePromoCode(promo.id, { isActive: !promo.isActive });
      if (!res.success) throw new Error(res.error || 'Failed to update promo status');
      showToast('success', `প্রোমো কোড '${promo.code}' এখন ${!promo.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}।`);
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleDeletePromo = async (promo: PromoCode) => {
    const confirm = await Swal.fire({
      title: 'প্রোমো কোড মুছবেন?',
      html: `আপনি কি <b>${promo.code}</b> কোডটি ডিলিট করতে চান?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'হ্যাঁ, মুছুন',
      confirmButtonColor: '#e11d48',
      cancelButtonText: 'বাতিল',
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await deletePromoCode(promo.id);
      if (!res.success) throw new Error(res.error || 'Failed to delete promo');
      showToast('success', `প্রোমো কোড '${promo.code}' মুছে ফেলা হয়েছে।`);
      await loadSubscriptions();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  // 3. Promo Simulator Handler
  const handleSimulatePromo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!simPromoCodeInput.trim()) {
      showToast('warning', 'একটি প্রোমো কোড টাইপ করুন');
      return;
    }
    const chosenPlan = subscriptions.find((s) => s.id === simSelectedPlanId) || subscriptions[0];
    if (!chosenPlan) {
      showToast('warning', 'একটি সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন');
      return;
    }

    setIsSimulating(true);
    try {
      const res = await validatePromoCode(simPromoCodeInput.trim(), chosenPlan.offerPrice);
      setSimResult({
        ...res,
        planTitle: chosenPlan.title,
        originalPrice: chosenPlan.offerPrice,
      });
    } catch (err: any) {
      setSimResult({
        valid: false,
        message: err.message || 'ভ্যালিডেশন ব্যর্থ হয়েছে',
      });
    } finally {
      setIsSimulating(false);
    }
  };

  // 4. 1-Week Guest Data Retention Purge Handler
  const handlePurgeGuestData = async () => {
    const confirm = await Swal.fire({
      title: '৭ দিনের পুরাতন গেস্ট ডেটা ক্লিনআপ?',
      html: `
        <div class="text-left text-xs text-slate-600 dark:text-slate-300 space-y-2">
          <p>📌 <b>পলিসি লক্ষ্য:</b> বর্তমান ফ্রি লঞ্চিং পর্বে জনপ্রিয়তা বৃদ্ধির জন্য সব কিছু আনলিমিটেড ফ্রি রাখা হচ্ছে। তবে ডাটাবেজ অপ্টিমাইজেশনের স্বার্থে ৭ দিনের অধিক পুরাতন গেস্ট ফলাফল মুছে ফেলা হবে।</p>
          <p>🔒 <b>সুরক্ষিত ডেটা:</b> সকল নিবন্ধিত ইউজার অ্যাকাউন্ট, কাস্টম শিডিউলড এক্সাম ও অফিসিয়াল লিডারবোর্ড রেকর্ড ১০০% নিরাপদ ও অপরিবর্তিত থাকবে।</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'হ্যাঁ, ক্লিনআপ কার্যকর করুন',
      confirmButtonColor: '#0A2540',
      cancelButtonText: 'বাতিল',
    });

    if (!confirm.isConfirmed) return;

    setIsPurgingData(true);
    try {
      const res = await purgeOldGuestData(7);
      if (res.success) {
        Swal.fire({
          title: 'ক্লিনআপ সম্পন্ন!',
          html: `<p class="text-sm">৭ দিনের পুরাতন <b>${res.purgedCount}টি</b> ফলাফল সফলভাবে মুছে ডাটাবেজ অপ্টিমাইজ করা হয়েছে।<br>অবশিষ্ট ফলাফল: <b>${res.remainingCount}টি</b></p>`,
          icon: 'success',
        });
        await loadSubscriptions();
      } else {
        Swal.fire('ত্রুটি', res.message || 'ক্লিনআপ ব্যর্থ হয়েছে', 'error');
      }
    } catch (err: any) {
      Swal.fire('ত্রুটি', err.message, 'error');
    } finally {
      setIsPurgingData(false);
    }
  };


  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        !userSearchTerm.trim() ||
        u.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
        (u.targetExam && u.targetExam.toLowerCase().includes(userSearchTerm.toLowerCase())) ||
        (u.institutionOrOrg && u.institutionOrOrg.toLowerCase().includes(userSearchTerm.toLowerCase()));

      const matchesRole =
        userRoleFilter === 'all' || u.role === userRoleFilter;

      const matchesStatus =
        userStatusFilter === 'all' ||
        (userStatusFilter === 'active' && (u.status === 'active' || !u.status)) ||
        (userStatusFilter === 'restricted' && u.status === 'restricted') ||
        (userStatusFilter === 'disabled' && u.status === 'disabled');

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, userSearchTerm, userRoleFilter, userStatusFilter]);

  // --- User Management Action Handlers ---
  const handleQuickRoleChange = async (targetUser: AdminUser, newRole: UserRole) => {
    if (targetUser.role === newRole) return;

    if (!isCurrentUserSuperAdmin) {
      Swal.fire({
        title: 'Super Admin Only',
        html: '<p class="text-sm">Only the <b>Super Admin</b> (<code>junayedahmednipun@gmail.com</code>) can change user roles.</p><p class="text-xs text-slate-500 mt-2">Other administrators cannot modify roles between User and Admin.</p>',
        icon: 'warning',
        confirmButtonColor: '#7c3aed',
      });
      return;
    }

    const roleName = newRole === 'admin' ? 'Administrator' : 'User';
    const confirm = await Swal.fire({
      title: 'Update User Role?',
      html: `Change role of <b>${targetUser.name}</b> (${targetUser.email}) to <b class="capitalize text-purple-600">${roleName}</b>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Yes, Make ${roleName}`,
      confirmButtonColor: '#7c3aed',
      cancelButtonText: 'Cancel'
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await updateAdminUser(targetUser.id, {
        role: newRole,
        adminEmail: currentAuthUser?.email || 'junayedahmednipun@gmail.com'
      });
      if (!res.success) {
        Swal.fire('Error', res.error || 'Failed to update role', 'error');
        return;
      }
      showToast('success', `${targetUser.name} is now assigned the ${roleName} role.`);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleOpenRestrictModal = (user: AdminUser) => {
    setSelectedUserForRestrict(user);
    setRestrictDurationHours(24);
    setRestrictReason('Exam integrity investigation / unfair means review');
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    setRestrictCustomDate(toDatetimeLocal(d.toISOString()));
  };

  const handleConfirmRestrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForRestrict) return;

    setIsRestrictingUser(true);
    try {
      const payload: any = {
        status: 'restricted',
        restrictionReason: restrictReason.trim() || 'Temporary administrative restriction',
      };

      if (restrictDurationHours === -1) {
        if (!restrictCustomDate) {
          Swal.fire('Required', 'Please pick a restriction end date & time', 'warning');
          setIsRestrictingUser(false);
          return;
        }
        payload.restrictedUntil = new Date(restrictCustomDate).toISOString();
      } else {
        payload.restrictionDurationHours = restrictDurationHours;
      }

      const res = await updateAdminUser(selectedUserForRestrict.id, payload);
      if (!res.success) {
        Swal.fire('Restriction Failed', res.error || 'Failed to restrict user', 'error');
        return;
      }

      Swal.fire({
        title: 'Account Restricted',
        text: `${selectedUserForRestrict.name} has been temporarily restricted.`,
        icon: 'warning',
        timer: 2200,
        showConfirmButton: false
      });
      setSelectedUserForRestrict(null);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setIsRestrictingUser(false);
    }
  };

  const handleLiftRestriction = async (targetUser: AdminUser) => {
    const confirm = await Swal.fire({
      title: 'Lift Restriction / Reactivate?',
      html: `Restore <b>${targetUser.name}</b> to active standing? They will regain full access to mock exams and leaderboards.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Restore Access',
      confirmButtonColor: '#059669',
      cancelButtonText: 'Cancel'
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await activateAdminUser(targetUser.id);
      if (!res.success) {
        Swal.fire('Error', res.error || 'Failed to restore user', 'error');
        return;
      }
      showToast('success', `${targetUser.name} is now restored to active standing.`);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleOpenDisableModal = (user: AdminUser) => {
    setSelectedUserForDisable(user);
    setDisableReason('Deactivated due to policy and conduct violations');
  };

  const handleConfirmDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForDisable) return;

    setIsDisablingUser(true);
    try {
      const res = await updateAdminUser(selectedUserForDisable.id, {
        status: 'disabled',
        disabledReason: disableReason.trim() || 'Deactivated by administrator'
      });
      if (!res.success) {
        Swal.fire('Error', res.error || 'Failed to disable user', 'error');
        return;
      }

      Swal.fire({
        title: 'Account Deactivated',
        text: `${selectedUserForDisable.name} has been disabled.`,
        icon: 'info',
        timer: 2000,
        showConfirmButton: false
      });
      setSelectedUserForDisable(null);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setIsDisablingUser(false);
    }
  };

  const handleOpenEditUser = (user: AdminUser) => {
    setSelectedUserForEdit(user);
    setEditUserName(user.name);
    setEditUserTargetExam(user.targetExam || '');
    setEditUserOrg(user.institutionOrOrg || '');
    setEditUserRole(user.role);
    setEditUserNotes(user.notes || '');
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit) return;

    if (editUserRole !== selectedUserForEdit.role && !isCurrentUserSuperAdmin) {
      Swal.fire({
        title: 'Super Admin Access Required',
        html: '<p class="text-sm">Only the <b>Super Admin</b> (<code>junayedahmednipun@gmail.com</code>) can change user roles.</p>',
        icon: 'warning',
      });
      return;
    }

    setIsSavingUserEdit(true);
    try {
      const res = await updateAdminUser(selectedUserForEdit.id, {
        name: editUserName.trim(),
        targetExam: editUserTargetExam.trim(),
        institutionOrOrg: editUserOrg.trim(),
        role: editUserRole,
        notes: editUserNotes.trim(),
        adminEmail: currentAuthUser?.email || 'junayedahmednipun@gmail.com'
      });
      if (!res.success) {
        Swal.fire('Error', res.error || 'Failed to update user', 'error');
        return;
      }

      showToast('success', 'User profile and permissions updated');
      setSelectedUserForEdit(null);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setIsSavingUserEdit(false);
    }
  };

  const handleDeleteUser = async (targetUser: AdminUser) => {
    const confirm = await Swal.fire({
      title: 'Permanently Delete User?',
      html: `Delete <b>${targetUser.name}</b> (${targetUser.email})? This removes their profile and cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete Permanently',
      confirmButtonColor: '#e11d48',
      cancelButtonText: 'Cancel'
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await deleteAdminUser(targetUser.id);
      if (!res.success) {
        Swal.fire('Deletion Blocked', res.error || 'Failed to delete user', 'error');
        return;
      }
      showToast('success', `User account ${targetUser.name} removed.`);
      await loadUsers();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  useEffect(() => {
    loadAllData();

    // Default dates for exam (start = now, end = 2 hours later)
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatDt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    setExamStartTime(formatDt(now));
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    setExamEndTime(formatDt(twoHoursLater));
  }, []);

  // Filter topics based on question subject
  const availableTopicsForQ = topics.filter(
    (t) =>
      !qSubject ||
      t.subjectId.toLowerCase() === qSubject.toLowerCase() ||
      qSubject.toLowerCase().includes(t.subjectId.toLowerCase())
  );

  // --- Handlers ---
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) {
      showToast('warning', 'Subject name is required');
      return;
    }
    setIsSubmittingSub(true);
    try {
      const res = await createSubjectInDb({
        name: newSubName.trim(),
        code: newSubCode.trim() || newSubName.substring(0, 4).toUpperCase(),
        description: newSubDesc.trim(),
        color: newSubColor,
      });
      if (res.success && res.data) {
        showToast('success', `Subject "${res.data.name}" added to MongoDB Atlas!`);
        setNewSubName('');
        setNewSubCode('');
        setNewSubDesc('');
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to create subject');
      }
    } finally {
      setIsSubmittingSub(false);
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim() || !topicSelectedSubject) {
      showToast('warning', 'Select a subject and enter topic name');
      return;
    }
    setIsSubmittingTopic(true);
    try {
      const res = await createTopicInDb({
        subjectId: topicSelectedSubject,
        name: newTopicName.trim(),
        description: newTopicDesc.trim(),
      });
      if (res.success && res.data) {
        showToast('success', `Topic "${res.data.name}" added under ${topicSelectedSubject}!`);
        setNewTopicName('');
        setNewTopicDesc('');
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to create topic');
      }
    } finally {
      setIsSubmittingTopic(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qQuestion.trim() || !qOptA.trim() || !qOptB.trim()) {
      showToast('warning', 'Question text and at least Options A & B are required');
      return;
    }
    const options = [qOptA.trim(), qOptB.trim(), qOptC.trim(), qOptD.trim()].filter(Boolean);
    const correctMap = { A: qOptA.trim(), B: qOptB.trim(), C: qOptC.trim(), D: qOptD.trim() };
    const correctAnswer = correctMap[qCorrectIndex];

    if (!correctAnswer) {
      showToast('warning', `Please provide text for the correct Option ${qCorrectIndex}`);
      return;
    }

    setIsSubmittingQ(true);
    try {
      const res = await addQuestionToDb({
        subject: qSubject || 'Operating System',
        topic: qTopic || (availableTopicsForQ[0]?.name ?? 'General'),
        question: qQuestion.trim(),
        options,
        correctAnswer,
        explanation: qExplanation.trim(),
        difficulty: qDifficulty,
        tags: qTags.split(',').map((t) => t.trim()).filter(Boolean),
      });

      if (res.success) {
        showToast('success', 'Question saved directly to MongoDB Atlas Question Bank!');
        setQQuestion('');
        setQOptA('');
        setQOptB('');
        setQOptC('');
        setQOptD('');
        setQExplanation('');
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to add question');
      }
    } finally {
      setIsSubmittingQ(false);
    }
  };

  const handleCreateCustomExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) {
      showToast('warning', 'Please enter Exam Title');
      return;
    }
    if (examSubjects.length === 0) {
      showToast('warning', 'Select at least one subject for the exam');
      return;
    }
    if (!examStartTime || !examEndTime) {
      showToast('warning', 'Set both start and end times');
      return;
    }
    if (new Date(examEndTime).getTime() <= new Date(examStartTime).getTime()) {
      showToast('warning', 'End time must be after start time');
      return;
    }

    setIsSubmittingExam(true);
    try {
      const res = await createCustomExamInDb({
        title: examTitle.trim(),
        description: examDesc.trim(),
        subjects: examSubjects,
        topics: examSubjects.length === 1 ? examTopics : [],
        questionCount: examQCount,
        timeMinutes: examTimeMins,
        startTime: new Date(examStartTime).toISOString(),
        endTime: new Date(examEndTime).toISOString(),
        negativeMarking: examNegativeMarking,
        totalMarks: examQCount,
        passingMarks: Math.ceil(examQCount * 0.4),
        accessType: examAccessType,
        isPaidOnly: examAccessType === 'paid_only',
      });

      if (res.success && res.data) {
        Swal.fire({
          title: 'Custom Exam Scheduled! 🚀',
          html: `
            <div style="text-align: left; font-size: 13px; line-height: 1.6;">
              <p><strong>Exam:</strong> ${res.data.title}</p>
              <p><strong>Target Audience:</strong> ${res.data.accessType === 'paid_only' ? '👑 Paid Students Only (Exclusive)' : '🌐 All Students (Free & Public)'}</p>
              <p><strong>Questions:</strong> ${res.data.questionCount} selected from Database</p>
              <p><strong>Live Schedule:</strong> ${new Date(res.data.startTime).toLocaleString()} to ${new Date(res.data.endTime).toLocaleString()}</p>
              <p style="color: #00A86B; font-weight: bold; margin-top: 8px;">
                ${res.data.accessType === 'paid_only'
                  ? '✓ Available strictly to Paid Students on their scheduled exam page. Excluded from free candidates.'
                  : '✓ Visible and open to all candidates across the platform!'}
              </p>
            </div>
          `,
          icon: 'success',
          confirmButtonColor: '#00A86B',
        });
        setExamTitle('');
        setExamDesc('');
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to schedule exam');
      }
    } finally {
      setIsSubmittingExam(false);
    }
  };

  const handleToggleExamAccess = async (exam: CustomExam) => {
    const isCurrentlyPaid = exam.accessType === 'paid_only' || exam.isPaidOnly;
    const newAccessType = isCurrentlyPaid ? 'all' : 'paid_only';
    const newIsPaidOnly = !isCurrentlyPaid;
    try {
      const res = await updateCustomExamInDb(exam.id, {
        accessType: newAccessType,
        isPaidOnly: newIsPaidOnly,
      });
      if (res.success) {
        showToast(
          'success',
          `Exam switched to ${newIsPaidOnly ? '👑 Paid Students Only' : '🌐 All Students (Free)'}`
        );
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to toggle exam access');
      }
    } catch {
      showToast('error', 'Failed to toggle exam access');
    }
  };

  const handleToggleUserPaid = async (user: AdminUser) => {
    const isCurrentlyPaid = Boolean(user.isPaidStudent);
    const newStatus = !isCurrentlyPaid;
    try {
      const res = await updateAdminUser(user.id, {
        isPaidStudent: newStatus,
        subscriptionPlanTitle: newStatus ? 'IT Officer Pro Pass' : '',
        subscriptionExpiresAt: newStatus
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
      });
      if (res.success) {
        showToast(
          'success',
          `${user.name} is now ${newStatus ? 'marked as Paid Student (Pro Pass)' : 'reverted to Free Student'}`
        );
        loadUsers();
      } else {
        showToast('error', res.error || 'Failed to update user status');
      }
    } catch {
      showToast('error', 'Error updating user paid status');
    }
  };

  const handleViewLeaderboard = async (exam: CustomExam) => {
    setSelectedExamForLb(exam);
    setIsLoadingLb(true);
    try {
      const lb = await fetchCustomExamLeaderboardFromDb(exam.id);
      setExamLeaderboard(lb);
    } catch {
      setExamLeaderboard([]);
    } finally {
      setIsLoadingLb(false);
    }
  };

  const handleStartEditExam = (exam: CustomExam) => {
    setEditingExam(exam);
    setEditExamTitle(exam.title);
    setEditExamDesc(exam.description || '');
    setEditExamSubjects(Array.isArray(exam.subjects) ? exam.subjects : []);
    setEditExamTopics(Array.isArray(exam.topics) ? exam.topics : []);
    setEditExamQCount(exam.questionCount || 20);
    setEditExamTimeMins(exam.timeMinutes || 20);
    setEditExamStartTime(toDatetimeLocal(exam.startTime));
    setEditExamEndTime(toDatetimeLocal(exam.endTime));
    setEditExamNegativeMarking(exam.negativeMarking ?? 0.25);
    setEditExamAccessType(exam.accessType === 'paid_only' || exam.isPaidOnly ? 'paid_only' : 'all');
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam) return;
    if (!editExamTitle.trim()) {
      showToast('warning', 'Exam title is required');
      return;
    }
    if (!editExamStartTime || !editExamEndTime) {
      showToast('warning', 'Set both start and end times');
      return;
    }
    if (new Date(editExamEndTime).getTime() <= new Date(editExamStartTime).getTime()) {
      showToast('warning', 'End time must be after start time');
      return;
    }

    setIsSavingExam(true);
    try {
      const res = await updateCustomExamInDb(editingExam.id, {
        title: editExamTitle.trim(),
        description: editExamDesc.trim(),
        subjects: editExamSubjects,
        topics: editExamSubjects.length === 1 ? editExamTopics : [],
        questionCount: editExamQCount,
        timeMinutes: editExamTimeMins,
        startTime: new Date(editExamStartTime).toISOString(),
        endTime: new Date(editExamEndTime).toISOString(),
        negativeMarking: editExamNegativeMarking,
        totalMarks: editExamQCount,
        passingMarks: Math.ceil(editExamQCount * 0.4),
        accessType: editExamAccessType,
        isPaidOnly: editExamAccessType === 'paid_only',
      });

      if (res.success && res.data) {
        showToast('success', 'Scheduled exam updated successfully! ✨');
        setEditingExam(null);
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to update exam');
      }
    } finally {
      setIsSavingExam(false);
    }
  };

  const handleDeleteExam = async (exam: CustomExam) => {
    const result = await Swal.fire({
      title: 'Delete Scheduled Exam?',
      text: `Are you sure you want to delete "${exam.title}"? This will remove its schedule and candidate submissions.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, delete exam',
      cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
      const res = await deleteCustomExamInDb(exam.id);
      if (res.success) {
        showToast('success', 'Scheduled exam deleted successfully');
        setCustomExams((prev) => prev.filter((e) => e.id !== exam.id));
        if (selectedExamForLb?.id === exam.id) {
          setSelectedExamForLb(null);
          setExamLeaderboard([]);
        }
      } else {
        showToast('error', res.error || 'Failed to delete exam');
      }
    }
  };

  const handleStartEditSubject = (sub: Subject) => {
    setEditingSubject(sub);
    setEditSubName(sub.name);
    setEditSubCode(sub.code || '');
    setEditSubDesc(sub.description || '');
    setEditSubColor(sub.color || 'cyan');
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    if (!editSubName.trim()) {
      showToast('warning', 'Subject name is required');
      return;
    }

    setIsSavingSub(true);
    try {
      const res = await updateSubjectInDb(editingSubject.id, {
        name: editSubName.trim(),
        code: editSubCode.trim().toUpperCase(),
        description: editSubDesc.trim(),
        color: editSubColor,
      });

      if (res.success && res.data) {
        showToast('success', 'Subject updated successfully! 📚');
        setEditingSubject(null);
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to update subject');
      }
    } finally {
      setIsSavingSub(false);
    }
  };

  const handleDeleteSubject = async (sub: Subject) => {
    const result = await Swal.fire({
      title: 'Delete Subject?',
      text: `Are you sure you want to delete "${sub.name}"? All topics under this subject will also be deleted.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, delete subject',
      cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
      const res = await deleteSubjectInDb(sub.id);
      if (res.success) {
        showToast('success', 'Subject deleted successfully');
        setSubjects((prev) => prev.filter((s) => s.id !== sub.id));
        setTopics((prev) => prev.filter((t) => t.subjectId !== sub.id && t.subjectId.toLowerCase() !== sub.name.toLowerCase()));
      } else {
        showToast('error', res.error || 'Failed to delete subject');
      }
    }
  };

  const handleStartEditTopic = (top: Topic) => {
    setEditingTopic(top);
    setEditTopicName(top.name);
    setEditTopicSubjectId(top.subjectId);
    setEditTopicDesc(top.description || '');
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic) return;
    if (!editTopicName.trim()) {
      showToast('warning', 'Topic name is required');
      return;
    }

    setIsSavingTopic(true);
    try {
      const res = await updateTopicInDb(editingTopic.id, {
        name: editTopicName.trim(),
        subjectId: editTopicSubjectId,
        description: editTopicDesc.trim(),
      });

      if (res.success && res.data) {
        showToast('success', 'Topic updated successfully! 🎯');
        setEditingTopic(null);
        loadAllData();
      } else {
        showToast('error', res.error || 'Failed to update topic');
      }
    } finally {
      setIsSavingTopic(false);
    }
  };

  const handleDeleteTopic = async (top: Topic) => {
    const result = await Swal.fire({
      title: 'Delete Topic?',
      text: `Are you sure you want to delete topic "${top.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, delete topic',
      cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
      const res = await deleteTopicInDb(top.id);
      if (res.success) {
        showToast('success', 'Topic deleted successfully');
        setTopics((prev) => prev.filter((t) => t.id !== top.id));
      } else {
        showToast('error', res.error || 'Failed to delete topic');
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#0A2540] to-cyan-950 p-6 sm:p-8 text-white border border-cyan-800/40 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Admin Control Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Subject, Question Bank &amp; Custom Exam Manager
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Create subjects, topics, add real questions to MongoDB Atlas collections, and publish scheduled live exams that appear on the candidate top marquee with strict official leaderboards.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAllData}
            disabled={isLoading}
            className="self-start md:self-center px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center gap-2 border border-white/20 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Cloud Data</span>
          </button>
        </div>

        {/* Stats Badges */}
        <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-cyan-300 font-semibold">Total Subjects</div>
            <div className="text-xl font-black font-mono mt-0.5">{subjects.length}</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-emerald-300 font-semibold">Total Topics</div>
            <div className="text-xl font-black font-mono mt-0.5">{topics.length}</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-amber-300 font-semibold">DB Question Bank</div>
            <div className="text-xl font-black font-mono mt-0.5">{dbQuestions.length}+</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-purple-300 font-semibold">Custom Scheduled Exams</div>
            <div className="text-xl font-black font-mono mt-0.5">{customExams.length}</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-pink-300 font-semibold">Platform Users</div>
            <div className="text-xl font-black font-mono mt-0.5">{users.length}</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-rose-300 font-semibold">Live Subscription Offers</div>
            <div className="text-xl font-black font-mono mt-0.5">{subscriptions.filter((s) => s.isPublished).length}/{subscriptions.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('custom_exams')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'custom_exams'
              ? 'bg-[#00C0F0] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Schedule Custom Exam (DB)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'questions'
              ? 'bg-[#00A86B] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Questions to Topic</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('subjects_topics')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'subjects_topics'
              ? 'bg-[#0A2540] text-white shadow-xs dark:bg-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Create Subjects &amp; Topics</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('leaderboards')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'leaderboards'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Exam Leaderboards</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'users'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Management</span>
          {users.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-mono">
              {users.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('subscriptions')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'subscriptions'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Crown className="w-4 h-4 text-amber-300" />
          <span>Publish Subscriptions &amp; Offers</span>
          {subscriptions.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-mono">
              {subscriptions.filter((s) => s.isPublished).length}/{subscriptions.length} Live
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Schedule Custom Exam from DB */}
      {activeTab === 'custom_exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Creator Form */}
          <div className="lg:col-span-7 bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Create Scheduled Custom Exam from Database
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select subjects, configure live schedule time, and publish to the candidate marquee
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateCustomExam} className="space-y-4">
              {/* Target Student Category / Access Level */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-300 dark:border-amber-700/60 space-y-2">
                <label className="block text-xs font-black text-slate-800 dark:text-slate-100">
                  Target Student Category &amp; Access Permissions *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExamAccessType('paid_only')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      examAccessType === 'paid_only'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <span>Paid Students Only</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
                          PRO
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        Exclusively for paid students on their scheduled exam page. Strictly hidden from free students.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExamAccessType('all')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      examAccessType === 'all'
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                        <span>All Students (Free &amp; Public)</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-cyan-100 dark:bg-cyan-900 text-cyan-800 dark:text-cyan-200">
                          FREE
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        Visible and open to all candidates on the public custom exam page.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Exam Title *
                </label>
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="e.g. Bangladesh Bank IT Officer Special Grand Mock 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={examDesc}
                  onChange={(e) => setExamDesc(e.target.value)}
                  placeholder="Explain syllabus, target job post, rules, or instructions..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Subject Multi-Select with Quick Actions */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Subjects to include (questions will be sampled from DB) *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExamSubjects(subjects.map((s) => s.name))}
                      className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Select All ({subjects.length})
                    </button>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <button
                      type="button"
                      onClick={() => setExamSubjects([])}
                      className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {subjects.map((s) => {
                    const isSelected = examSubjects.includes(s.name);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setExamSubjects((prev) =>
                            isSelected ? prev.filter((name) => name !== s.name) : [...prev, s.name]
                          );
                        }}
                        className={`p-2 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'border-cyan-500 bg-cyan-50/80 dark:bg-cyan-950/40 text-cyan-900 dark:text-cyan-200 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <span className="truncate">{s.name}</span>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topic Selection - Single Subject vs Multi-Subject Rule */}
              {examSubjects.length === 1 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00A86B]" />
                      <span>Select Topics in "{examSubjects[0]}" ({examTopics.length} selected)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExamTopics(availableTopicsForScheduledExam.map((t) => t.name))}
                        className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        Select All Topics
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <button
                        type="button"
                        onClick={() => setExamTopics([])}
                        className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {availableTopicsForScheduledExam.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {availableTopicsForScheduledExam.map((t) => {
                        const isChecked = examTopics.includes(t.name);
                        return (
                          <button
                            key={t.id || t.name}
                            type="button"
                            onClick={() => {
                              setExamTopics((prev) =>
                                isChecked ? prev.filter((name) => name !== t.name) : [...prev, t.name]
                              );
                            }}
                            className={`p-2 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
                              isChecked
                                ? 'border-[#00A86B] bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate">{t.name}</span>
                            {isChecked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#00A86B] shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">No topics found for this subject. All subject questions will be included.</p>
                  )}
                </div>
              )}

              {examSubjects.length > 1 && (
                <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Multi-subject mode: Topic selection is disabled.
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
                    Questions will be sampled evenly across all {examSubjects.length} subjects
                  </span>
                </div>
              )}

              {/* Question Count & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Question Count
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={examQCount}
                    onChange={(e) => setExamQCount(parseInt(e.target.value) || 20)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={examTimeMins}
                    onChange={(e) => setExamTimeMins(parseInt(e.target.value) || 20)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {/* Scheduled Start & End Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Exam Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={examStartTime}
                    onChange={(e) => setExamStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Exam End Time (Leaderboard Closes) *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={examEndTime}
                    onChange={(e) => setExamEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                </div>
              </div>

              {/* Negative marking note */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                <AlertCircle className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Official Leaderboard Policy:</strong> Only candidate's <strong>first attempt</strong> submitted strictly between Start Time and End Time will enter the official leaderboard. Any retake or submission after End Time is preserved for practice!
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmittingExam}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:brightness-105 active:scale-98 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <Calendar className="w-4 h-4" />
                <span>{isSubmittingExam ? 'Scheduling in MongoDB Atlas...' : 'Publish Scheduled Custom Exam & Start Marquee'}</span>
              </button>
            </form>
          </div>

          {/* List of Scheduled Custom Exams */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Active &amp; Past Custom Exams</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                  {customExams.length}
                </span>
              </h3>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {customExams.map((ex) => {
                const now = Date.now();
                const start = new Date(ex.startTime).getTime();
                const end = new Date(ex.endTime).getTime();
                const isLive = now >= start && now <= end;
                const isPast = now > end;

                return (
                  <div
                    key={ex.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-cyan-100/80 dark:border-slate-800 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {ex.accessType === 'paid_only' || ex.isPaidOnly ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-rose-500 text-white flex items-center gap-1 shadow-xs">
                              <Crown className="w-2.5 h-2.5" />
                              <span>Paid Only</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300/40 flex items-center gap-1">
                              <Globe className="w-2.5 h-2.5 text-cyan-500" />
                              <span>All Students</span>
                            </span>
                          )}

                          {!isLive && !isPast && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white flex items-center gap-1">
                              <span>UPCOMING</span>
                              <span>•</span>
                              <ExamCountdown startTime={ex.startTime} endTime={ex.endTime} variant="compact" />
                            </span>
                          )}
                          {isLive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500 text-white flex items-center gap-1 animate-pulse">
                              <span>LIVE NOW</span>
                              <span>•</span>
                              <ExamCountdown startTime={ex.startTime} endTime={ex.endTime} variant="compact" />
                            </span>
                          )}
                          {isPast && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              ARCHIVED (PRACTICE)
                            </span>
                          )}
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {ex.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {ex.description}
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 space-y-0.5">
                      <div>🕒 Window: {new Date(ex.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &rarr; {new Date(ex.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}</div>
                      <div>📚 Qs: {ex.questionCount} • Duration: {ex.timeMinutes} mins</div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleViewLeaderboard(ex)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-300/60 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="View Dedicated Leaderboard"
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">Leaderboard</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleExamAccess(ex)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                          ex.accessType === 'paid_only' || ex.isPaidOnly
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                        title={ex.accessType === 'paid_only' || ex.isPaidOnly ? 'Change to Free / All Students' : 'Restrict to Paid Students Only'}
                      >
                        {ex.accessType === 'paid_only' || ex.isPaidOnly ? (
                          <>
                            <Crown className="w-3 h-3 text-amber-600" />
                            <span>Paid</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3 h-3 text-cyan-600" />
                            <span>Free</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEditExam(ex)}
                        className="py-1.5 px-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 hover:bg-cyan-100 border border-cyan-300/60 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        title="Edit Exam"
                      >
                        <Pencil className="w-3.5 h-3.5 text-cyan-600" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteExam(ex)}
                        className="py-1.5 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 border border-rose-300/60 dark:border-rose-800 text-rose-700 dark:text-rose-400 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        title="Delete Exam"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Add Questions */}
      {activeTab === 'questions' && (
        <div className="bg-white dark:bg-[#071626] rounded-3xl border border-emerald-100/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Add Questions to Subject &amp; Topic Collection
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Questions will be inserted directly into the subject's dedicated MongoDB Atlas cloud collection
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateQuestion} className="space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subject *
                </label>
                <select
                  value={qSubject}
                  onChange={(e) => setQSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 font-medium"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Topic (or custom) *
                </label>
                <input
                  type="text"
                  required
                  list="topic-datalist"
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                  placeholder="Select or type topic name..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
                <datalist id="topic-datalist">
                  {availableTopicsForQ.map((t) => (
                    <option key={t.id} value={t.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Difficulty Level
                </label>
                <select
                  value={qDifficulty}
                  onChange={(e) => setQDifficulty(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Question Text *
              </label>
              <textarea
                rows={3}
                required
                value={qQuestion}
                onChange={(e) => setQQuestion(e.target.value)}
                placeholder="Enter complete multiple-choice question problem..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Option A *
                </label>
                <input
                  type="text"
                  required
                  value={qOptA}
                  onChange={(e) => setQOptA(e.target.value)}
                  placeholder="Text for Option A"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Option B *
                </label>
                <input
                  type="text"
                  required
                  value={qOptB}
                  onChange={(e) => setQOptB(e.target.value)}
                  placeholder="Text for Option B"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Option C
                </label>
                <input
                  type="text"
                  value={qOptC}
                  onChange={(e) => setQOptC(e.target.value)}
                  placeholder="Text for Option C"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Option D
                </label>
                <input
                  type="text"
                  value={qOptD}
                  onChange={(e) => setQOptD(e.target.value)}
                  placeholder="Text for Option D"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Correct Option selector */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <label className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-2">
                Which option is the Correct Answer? *
              </label>
              <div className="flex gap-4">
                {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={qCorrectIndex === opt}
                      onChange={() => setQCorrectIndex(opt)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Option {opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Detailed Explanation &amp; Reference
              </label>
              <textarea
                rows={2}
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Explain why this answer is correct, key formulas or official guidelines..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={qTags}
                onChange={(e) => setQTags(e.target.value)}
                placeholder="e.g. Bangladesh Bank, BPSC, Gate, SO-IT"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingQ}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isSubmittingQ ? 'Saving to Database...' : 'Save Question to Atlas Database'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Create & Manage Subjects & Topics */}
      {activeTab === 'subjects_topics' && (
        <div className="space-y-6">
          {/* Top Row: Create Subject & Create Topic forms */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Subject */}
            <div className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                <BookOpen className="w-5 h-5 text-cyan-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Create New Subject
                </h3>
              </div>

              <form onSubmit={handleCreateSubject} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    placeholder="e.g. Artificial Intelligence & Machine Learning"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subject Code (Short)
                  </label>
                  <input
                    type="text"
                    value={newSubCode}
                    onChange={(e) => setNewSubCode(e.target.value)}
                    placeholder="e.g. AIML"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={newSubDesc}
                    onChange={(e) => setNewSubDesc(e.target.value)}
                    placeholder="Core syllabus and topics covered in this subject..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingSub}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingSub ? 'Creating...' : '+ Create Subject in Atlas'}
                </button>
              </form>
            </div>

            {/* Create Topic under Subject */}
            <div className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Create Topic Under Subject
                </h3>
              </div>

              <form onSubmit={handleCreateTopic} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Parent Subject *
                  </label>
                  <select
                    value={topicSelectedSubject}
                    onChange={(e) => setTopicSelectedSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 font-semibold"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Topic Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="e.g. Neural Networks & Backpropagation"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Topic Description
                  </label>
                  <textarea
                    rows={2}
                    value={newTopicDesc}
                    onChange={(e) => setNewTopicDesc(e.target.value)}
                    placeholder="Brief synopsis of what this topic tests..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingTopic}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingTopic ? 'Creating...' : '+ Create Topic in Atlas'}
                </button>
              </form>
            </div>
          </div>

          {/* Manage Existing Subjects */}
          <div className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-cyan-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Manage Existing Subjects ({filteredSubjects.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Edit names, codes, descriptions, or delete subjects
                  </p>
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={subjectSearchTerm}
                  onChange={(e) => setSubjectSearchTerm(e.target.value)}
                  placeholder="Search subjects..."
                  className="pl-9 pr-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-cyan-500 w-full sm:w-56"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSubjects.map((sub) => {
                const subTopicsCount = topics.filter(
                  (t) =>
                    t.subjectId === sub.id ||
                    t.subjectId.toLowerCase() === sub.name.toLowerCase() ||
                    t.subjectId === sub.code?.toLowerCase()
                ).length;

                return (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3 hover:border-cyan-400/60 transition-all"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 font-mono text-[11px] font-bold">
                          {sub.code || 'SUB'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {subTopicsCount} Topics
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {sub.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {sub.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleStartEditSubject(sub)}
                        className="px-2.5 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 border border-cyan-300/60 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Edit Subject"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(sub)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-300/60 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Manage Existing Topics */}
          <div className="bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Manage Existing Topics ({filteredTopics.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Filter by subject, edit topic titles, descriptions, or remove topics
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={topicSubjectFilter}
                  onChange={(e) => setTopicSubjectFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All Subjects ({topics.length})</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={topicSearchTerm}
                    onChange={(e) => setTopicSearchTerm(e.target.value)}
                    placeholder="Search topics..."
                    className="pl-9 pr-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500 w-full sm:w-48"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTopics.map((top) => {
                const parentSub = subjects.find(
                  (s) =>
                    s.id === top.subjectId ||
                    s.name.toLowerCase() === top.subjectId.toLowerCase() ||
                    s.code.toLowerCase() === top.subjectId.toLowerCase()
                );

                return (
                  <div
                    key={top.id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3 hover:border-emerald-400/60 transition-all"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] truncate max-w-[200px]">
                          {parentSub ? parentSub.name : top.subjectId}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {top.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {top.description || 'Standard technical syllabus topic.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleStartEditTopic(top)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300/60 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Edit Topic"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTopic(top)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-300/60 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Delete Topic"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Exam Leaderboard Modal / View */}
      {activeTab === 'leaderboards' && (
        <div className="bg-white dark:bg-[#071626] rounded-3xl border border-amber-100/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Dedicated Leaderboards per Custom Exam
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Strictly ranks only first-time attempts submitted during the live schedule window
                </p>
              </div>
            </div>

            {/* Exam Picker */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Exam:
              </label>
              <select
                value={selectedExamForLb?.id || ''}
                onChange={(e) => {
                  const found = customExams.find((x) => x.id === e.target.value);
                  if (found) handleViewLeaderboard(found);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="">-- Select Custom Exam --</option>
                {customExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedExamForLb ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">
                    {selectedExamForLb.title}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Live Schedule: {new Date(selectedExamForLb.startTime).toLocaleString()} - {new Date(selectedExamForLb.endTime).toLocaleString()}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 self-start sm:self-auto">
                  {examLeaderboard.length} Ranked First-Time Submissions
                </span>
              </div>

              {isLoadingLb ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  Loading official leaderboard standings...
                </div>
              ) : examLeaderboard.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                        <th className="py-2.5 px-3">Rank</th>
                        <th className="py-2.5 px-3">Candidate</th>
                        <th className="py-2.5 px-3 text-right">Score</th>
                        <th className="py-2.5 px-3 text-right">Accuracy</th>
                        <th className="py-2.5 px-3 text-right">Time Taken</th>
                        <th className="py-2.5 px-3 text-right">Submission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {examLeaderboard.map((entry) => (
                        <tr key={entry.candidateName + entry.submittedAt} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="py-3 px-3 font-black text-sm">
                            {entry.rank === 1 ? '🥇 1' : entry.rank === 2 ? '🥈 2' : entry.rank === 3 ? '🥉 3' : `#${entry.rank}`}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                            <div>{entry.candidateName}</div>
                            {entry.badge && (
                              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-normal">
                                {entry.badge}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-black font-mono text-[#00A86B] text-sm">
                            {entry.score} / {entry.totalQuestions}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-cyan-600 dark:text-cyan-400 font-bold">
                            {entry.accuracy}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-500">
                            {Math.floor(entry.timeTakenSeconds / 60)}m {entry.timeTakenSeconds % 60}s
                          </td>
                          <td className="py-3 px-3 text-right text-[11px] text-slate-400">
                            {new Date(entry.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-slate-400 space-y-1">
                  <p>No eligible first-time submissions recorded yet during the live window.</p>
                  <p className="text-[11px]">Submissions made after the end time are preserved as practice only!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-xs text-slate-400">
              Please choose a scheduled custom exam from the dropdown above to inspect its dedicated leaderboard.
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* Tab 5: Professional User & Access Management */}
      {/* =================================================================== */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Top KPI Cards for Users */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-purple-100 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-purple-600 dark:text-purple-400">
                <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
                <Users className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">
                {users.length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Registered accounts</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-emerald-100 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span className="text-xs font-bold uppercase tracking-wider">Active</span>
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {users.filter((u) => u.status === 'active' || !u.status).length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Full access granted</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-indigo-100 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                <span className="text-xs font-bold uppercase tracking-wider">Admins</span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                {users.filter((u) => u.role === 'admin').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Admin &amp; Super Admin</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-amber-100 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                <span className="text-xs font-bold uppercase tracking-wider">Restricted</span>
                <Timer className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                {users.filter((u) => u.status === 'restricted').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Timed duration bans</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#071626] border border-rose-100 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                <span className="text-xs font-bold uppercase tracking-wider">Deactivated</span>
                <Ban className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400 mt-1">
                {users.filter((u) => u.status === 'disabled').length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Account suspended</div>
            </div>
          </div>

          {/* Super Admin Access & Role Control Banner */}
          {isCurrentUserSuperAdmin ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-300 dark:border-amber-700/60 rounded-2xl shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-slate-900 dark:text-white">Super Admin Control Active</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                      Root Authority
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Logged in as <span className="font-mono font-bold text-slate-900 dark:text-slate-200">{currentAuthUser?.email || 'junayedahmednipun@gmail.com'}</span>. Only you can change user roles between <b>User</b> and <b>Admin</b>.
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-300 dark:border-amber-700">
                  <Crown className="w-3.5 h-3.5" />
                  <span>2 Roles Only: 1. User &bull; 2. Admin</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">Administrator Mode</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      Role Modification Locked
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Logged in as <span className="font-mono text-slate-700 dark:text-slate-300">{currentAuthUser?.email || 'admin'}</span>. You can manage questions, exams, durations, and account restrictions. Role modification is exclusively reserved for Super Admin (<code>junayedahmednipun@gmail.com</code>).
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-900">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>Role Changes Locked</span>
              </div>
            </div>
          )}

          {/* User Management Main Card */}
          <div className="bg-white dark:bg-[#071626] rounded-3xl border border-purple-100/80 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-6">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <UserCog className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    Candidate &amp; Staff Account Management
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage accounts, enforce timed restrictions, disable accounts, and audit exam performances. Roles: strictly <b>User</b> &amp; <b>Admin</b>.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadUsers}
                  disabled={isLoadingUsers}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingUsers ? 'animate-spin' : ''}`} />
                  <span>Refresh Users</span>
                </button>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, email, target exam or university..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 font-medium"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={userRoleFilter}
                  onChange={(e: any) => setUserRoleFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  <option value="all">All Roles (Admin &amp; User)</option>
                  <option value="admin">Administrators Only</option>
                  <option value="candidate">Users Only</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={userStatusFilter}
                  onChange={(e: any) => setUserStatusFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  <option value="all">All Statuses (Active, Restricted, Disabled)</option>
                  <option value="active">Active Only</option>
                  <option value="restricted">Restricted (Timed Ban) Only</option>
                  <option value="disabled">Disabled Only</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            {isLoadingUsers ? (
              <div className="text-center py-16 text-xs text-slate-400 flex flex-col items-center gap-3">
                <RefreshCw className="w-6 h-6 animate-spin text-purple-600" />
                <span>Loading platform user records...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No users found matching current filters</p>
                <p className="text-xs text-slate-400">Try clearing your search query or selecting "All Roles / All Statuses"</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Candidate &amp; Identity</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">Student Tier</th>
                      <th className="py-3 px-3">Status &amp; Discipline</th>
                      <th className="py-3 px-3">Target Exam &amp; Org</th>
                      <th className="py-3 px-3 text-center">Exams Taken</th>
                      <th className="py-3 px-3 text-center">Best / Accuracy</th>
                      <th className="py-3 px-4 text-right">Administrative Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((user) => {
                      const isTargetSuperAdmin =
                        user.isSuperAdmin === true ||
                        user.id === 'usr_junayed_admin' ||
                        user.email.toLowerCase() === 'junayedahmednipun@gmail.com';
                      const isRootAdmin = isTargetSuperAdmin;
                      const isRestricted = user.status === 'restricted';
                      const isDisabled = user.status === 'disabled';
                      const isActive = !isRestricted && !isDisabled;

                      return (
                        <tr
                          key={user.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          {/* Candidate Identity */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={
                                  user.image ||
                                  `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.avatarSeed || user.name)}`
                                }
                                alt={user.name}
                                className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                  <span className="truncate">{user.name}</span>
                                  {isTargetSuperAdmin && (
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 uppercase tracking-wider flex items-center gap-0.5">
                                      <Crown className="w-2.5 h-2.5" />
                                      Super Admin
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{user.email}</span>
                                </div>
                                {user.createdAt && (
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    Joined: {new Date(user.createdAt).toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Role with Super Admin exclusive changer (Strictly User & Admin) */}
                          <td className="py-3 px-3">
                            <div className="space-y-1">
                              {isTargetSuperAdmin ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black bg-gradient-to-r from-amber-100 to-yellow-100 dark:from-amber-950/80 dark:to-yellow-950/80 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-xs">
                                  <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                  <span>Super Admin</span>
                                </span>
                              ) : user.role === 'admin' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Administrator</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>User</span>
                                </span>
                              )}

                              {/* Only Super Admin can change user roles; other admins cannot change roles */}
                              {!isTargetSuperAdmin && (
                                <div className="text-[10px] text-slate-400">
                                  {isCurrentUserSuperAdmin ? (
                                    <div className="flex items-center gap-1">
                                      <span>Set:</span>
                                      {user.role !== 'admin' ? (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickRoleChange(user, 'admin')}
                                          className="text-purple-600 dark:text-purple-400 hover:underline font-bold cursor-pointer"
                                          title="Promote to Administrator"
                                        >
                                          Make Admin
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickRoleChange(user, 'candidate')}
                                          className="text-slate-500 dark:text-slate-400 hover:underline font-semibold cursor-pointer"
                                          title="Demote to Standard User"
                                        >
                                          Make User
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1 text-slate-400" title="Only Super Admin (junayedahmednipun@gmail.com) can change roles">
                                      <Lock className="w-2.5 h-2.5 text-slate-400" />
                                      <span className="italic">Role locked (Super Admin only)</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Student Tier & Subscription Status */}
                          <td className="py-3 px-3">
                            <div className="space-y-1">
                              {user.isPaidStudent ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black bg-gradient-to-r from-amber-100 to-amber-200 dark:from-amber-950/80 dark:to-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-xs">
                                  <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                  <span>Paid Student</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                  <Globe className="w-3 h-3 text-slate-400" />
                                  <span>Free Tier</span>
                                </span>
                              )}

                              {!isTargetSuperAdmin && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserPaid(user)}
                                    className={`text-[10px] font-bold hover:underline cursor-pointer ${
                                      user.isPaidStudent
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-amber-600 dark:text-amber-400'
                                    }`}
                                    title={user.isPaidStudent ? 'Revert to Free Tier' : 'Upgrade to Paid Student Pro Pass'}
                                  >
                                    {user.isPaidStudent ? 'Revert to Free' : 'Grant Paid Pro'}
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Status & Discipline */}
                          <td className="py-3 px-3">
                            {isActive && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  <Check className="w-3 h-3" />
                                  <span>Active</span>
                                </span>
                                <div className="text-[10px] text-slate-400">Good standing</div>
                              </div>
                            )}

                            {isRestricted && (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                  <Timer className="w-3 h-3 animate-pulse" />
                                  <span>Restricted</span>
                                </span>
                                {user.restrictedUntil && (
                                  <div className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">
                                    Until: {new Date(user.restrictedUntil).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                )}
                                {user.restrictionReason && (
                                  <div className="text-[10px] text-slate-500 max-w-[170px] truncate" title={user.restrictionReason}>
                                    "{user.restrictionReason}"
                                  </div>
                                )}
                              </div>
                            )}

                            {isDisabled && (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                  <Ban className="w-3 h-3" />
                                  <span>Deactivated</span>
                                </span>
                                {user.disabledReason && (
                                  <div className="text-[10px] text-slate-500 max-w-[170px] truncate" title={user.disabledReason}>
                                    "{user.disabledReason}"
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Target Exam & Org */}
                          <td className="py-3 px-3">
                            <div className="space-y-0.5 max-w-[200px]">
                              <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {user.targetExam || 'General IT Officer'}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                                <GraduationCap className="w-3 h-3 shrink-0 text-slate-400" />
                                <span>{user.institutionOrOrg || 'CSE / IT'}</span>
                              </div>
                            </div>
                          </td>

                          {/* Exams Taken */}
                          <td className="py-3 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {user.examsTaken || 0}
                          </td>

                          {/* Best / Accuracy */}
                          <td className="py-3 px-3 text-center font-mono">
                            <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                              {user.bestScore || 0} pts
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {user.averageAccuracy || 0}% avg
                            </div>
                          </td>

                          {/* Administrative Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {/* If restricted or disabled: Quick lift/reactivate */}
                              {!isRootAdmin && (isRestricted || isDisabled) && (
                                <button
                                  type="button"
                                  onClick={() => handleLiftRestriction(user)}
                                  title="Lift restriction and restore account to active standing"
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Activate</span>
                                </button>
                              )}

                              {/* Restrict Duration Button */}
                              {!isRootAdmin && !isDisabled && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRestrictModal(user)}
                                  title="Temporarily restrict for a specific duration"
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1 border border-amber-200 dark:border-amber-800 transition-colors cursor-pointer"
                                >
                                  <Timer className="w-3.5 h-3.5" />
                                  <span>Restrict</span>
                                </button>
                              )}

                              {/* Disable Account Button */}
                              {!isRootAdmin && !isDisabled && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDisableModal(user)}
                                  title="Deactivate account"
                                  className="px-2 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Disable</span>
                                </button>
                              )}

                              {/* Edit Profile Info Button */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(user)}
                                title="Edit user profile details and notes"
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Account Button */}
                              {!isRootAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(user)}
                                  title="Permanently remove user"
                                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 hover:text-rose-600 text-slate-400 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* Tab 6: Publish Subscriptions, Course Offers & Promo Codes */}
      {/* =================================================================== */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          {/* Strategy & Roadmap Banner */}
          <div className="rounded-3xl bg-gradient-to-br from-[#0A2540] via-slate-900 to-rose-950 p-6 sm:p-7 text-white border border-rose-900/30 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold">
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>Monetization &amp; Business Strategy Hub</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Subscriptions, Course Offers &amp; Promo Codes
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
                  Manage and publish courses and subscription packages for your EdTech platform. Easily toggle between Published (Live) and Hidden (Draft) with a single click.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenCreateOffer}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add New Offer</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenCreatePromo}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>New Promo Code</span>
                </button>

                <button
                  type="button"
                  onClick={handlePurgeGuestData}
                  disabled={isPurgingData}
                  className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs flex items-center gap-2 border border-white/20 transition-all cursor-pointer"
                >
                  <Database className={`w-3.5 h-3.5 ${isPurgingData ? 'animate-spin' : ''}`} />
                  <span>7-Day Guest Cleanup</span>
                </button>
              </div>
            </div>

            {/* Strategic Phase Flow Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-4 border-t border-white/10 text-xs">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-cyan-300">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 flex items-center justify-center text-[11px] font-mono">1</span>
                  <span>Free Growth Phase (Current)</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Unlimited free mock tests for all candidates to rapidly build popularity. Database uses rolling 7-day cleanup for inactive guest records.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 flex items-center justify-center text-[11px] font-mono">2</span>
                  <span>Paid Subscription Phase</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  1-month and 3-month unlimited exam passes. Free tier accounts will be limited to 20 marks/day. Candidates can apply promo codes for discounts.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-rose-300">
                  <span className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center text-[11px] font-mono">3</span>
                  <span>Publish &amp; Hide Control</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Draft any course or offer ahead of time. Clicking &quot;Publish&quot; makes it instantly live to students. Easily hide it back into draft mode anytime.
                </p>
              </div>
            </div>
          </div>

          {/* Subscriptions / Offers Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-rose-500" />
                  <span>Packages &amp; Course Offers ({subscriptions.length})</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Toggle live status (Publish / Hide) or edit package details
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <Eye className="w-3.5 h-3.5" />
                  <span>{subscriptions.filter((s) => s.isPublished).length} Published (Live)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{subscriptions.filter((s) => !s.isPublished).length} Hidden (Draft)</span>
                </span>
              </div>
            </div>

            {subscriptions.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-[#071626] rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                <Crown className="w-10 h-10 text-slate-400 mx-auto" />
                <div className="text-sm font-bold text-slate-700 dark:text-slate-300">No subscription offers found</div>
                <button
                  type="button"
                  onClick={handleOpenCreateOffer}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create First Offer</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {subscriptions.map((plan) => {
                  const savings =
                    plan.regularPrice > plan.offerPrice
                      ? Math.round(((plan.regularPrice - plan.offerPrice) / plan.regularPrice) * 100)
                      : 0;

                  return (
                    <div
                      key={plan.id}
                      className={`relative rounded-3xl p-5 sm:p-6 transition-all border flex flex-col justify-between ${
                        plan.isPublished
                          ? 'bg-white dark:bg-[#071626] border-rose-200 dark:border-rose-900/40 shadow-sm hover:shadow-md'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700 opacity-90'
                      }`}
                    >
                      {/* Top Badges */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          {plan.tag ? (
                            <span className="px-2.5 py-0.8 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                              {plan.tag}
                            </span>
                          ) : (
                            <span />
                          )}

                          {/* Publish Status Badge */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.8 rounded-full text-[11px] font-bold border ${
                              plan.isPublished
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {plan.isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{plan.isPublished ? 'Published (Live)' : 'Hidden (Draft)'}</span>
                          </span>
                        </div>

                        {/* Title & Description */}
                        <div>
                          <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                            {plan.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {plan.description}
                          </p>
                        </div>

                        {/* Price & Duration */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] text-slate-400 font-medium">Offer Price</div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl sm:text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                                ৳{plan.offerPrice}
                              </span>
                              {plan.regularPrice > plan.offerPrice && (
                                <span className="text-xs text-slate-400 line-through font-mono">
                                  ৳{plan.regularPrice}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] text-slate-400 font-medium">Duration</div>
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              {plan.durationLabel}
                            </div>
                            {savings > 0 && (
                              <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                {savings}% OFF
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Exam Limits */}
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-400">Daily Exam Limit:</span>
                          <span className="font-bold text-purple-600 dark:text-purple-400 font-mono">
                            {plan.examLimit === 0 ? 'Unlimited Mock Tests' : `Max ${plan.examLimit} Marks`}
                          </span>
                        </div>

                        {/* Features List */}
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Features:</div>
                          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                            {plan.features.slice(0, 4).map((f, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                <span className="line-clamp-1">{f}</span>
                              </li>
                            ))}
                            {plan.features.length > 4 && (
                              <li className="text-[10px] text-slate-400 italic pl-5">
                                + {plan.features.length - 4} more features included
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>

                      {/* Card Action Footer */}
                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        {/* Toggle Publish / Hide Button */}
                        <button
                          type="button"
                          onClick={() => handleTogglePublishOffer(plan)}
                          className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            plan.isPublished
                              ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs'
                          }`}
                        >
                          {plan.isPublished ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                              <span>Hide Offer</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-white" />
                              <span>Publish (Live)</span>
                            </>
                          )}
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditOffer(plan)}
                          title="Edit package"
                          className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(plan)}
                          title="Delete package"
                          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Promo Codes & Live Simulator Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
            {/* Promo Codes Table (7 Cols) */}
            <div className="lg:col-span-7 bg-white dark:bg-[#071626] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-amber-500" />
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Promo Code Management ({promoCodes.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Create and manage promotional discount codes for candidates
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenCreatePromo}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>New Code</span>
                </button>
              </div>

              {promoCodes.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No promo codes created yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[11px]">
                        <th className="pb-2 font-bold">Code</th>
                        <th className="pb-2 font-bold">Discount</th>
                        <th className="pb-2 font-bold">Expiry</th>
                        <th className="pb-2 font-bold text-center">Usage</th>
                        <th className="pb-2 font-bold text-center">Status</th>
                        <th className="pb-2 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {promoCodes.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                          <td className="py-2.5 font-mono font-black text-slate-900 dark:text-white">
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              {p.code}
                            </span>
                          </td>
                          <td className="py-2.5 font-bold text-emerald-600 dark:text-emerald-400">
                            {p.discountType === 'percentage' ? `${p.discountValue}% OFF` : `৳${p.discountValue} OFF`}
                          </td>
                          <td className="py-2.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {p.validUntil || 'Lifetime'}
                          </td>
                          <td className="py-2.5 text-center font-mono text-slate-600 dark:text-slate-300">
                            {p.usageCount || 0}/{p.usageLimit || '∞'}
                          </td>
                          <td className="py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePromoActive(p)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                p.isActive
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {p.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditPromo(p)}
                                className="p-1 rounded-md text-cyan-600 hover:bg-cyan-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePromo(p)}
                                className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live Promo Code Tester / Simulator (5 Cols) */}
            <div className="lg:col-span-5 bg-white dark:bg-[#071626] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Percent className="w-5 h-5 text-emerald-500" />
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Promo Code Simulator &amp; Tester
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Test discount promo codes in real time against any package
                  </p>
                </div>
              </div>

              <form onSubmit={handleSimulatePromo} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Target Package
                  </label>
                  <select
                    value={simSelectedPlanId}
                    onChange={(e) => setSimSelectedPlanId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold"
                  >
                    {subscriptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} (৳{s.offerPrice}) {s.isPublished ? '• Live' : '• Hidden'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Type Promo Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={simPromoCodeInput}
                      onChange={(e) => setSimPromoCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. ITPREP50"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold tracking-wider"
                    />
                    <button
                      type="submit"
                      disabled={isSimulating}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-xs"
                    >
                      {isSimulating ? 'Testing...' : 'Apply Code'}
                    </button>
                  </div>
                </div>

                {/* Quick Chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                  <span className="text-slate-400">Click to test:</span>
                  {promoCodes.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSimPromoCodeInput(p.code)}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold hover:bg-slate-200 cursor-pointer"
                    >
                      {p.code}
                    </button>
                  ))}
                </div>

                {/* Simulation Result Box */}
                {simResult && (
                  <div
                    className={`mt-4 p-4 rounded-2xl border text-xs space-y-2.5 animate-in fade-in duration-200 ${
                      simResult.valid
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {simResult.valid ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span>{simResult.message}</span>
                    </div>

                    {simResult.valid && (
                      <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800/60 grid grid-cols-3 gap-2 font-mono text-center">
                        <div className="p-2 rounded-xl bg-white/60 dark:bg-slate-900/60">
                          <div className="text-[10px] text-slate-500">Original</div>
                          <div className="font-bold text-slate-800 dark:text-slate-200">৳{simResult.originalPrice}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-white/60 dark:bg-slate-900/60">
                          <div className="text-[10px] text-emerald-600">Discount</div>
                          <div className="font-bold text-emerald-600">-৳{simResult.discountAmount}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-emerald-600 text-white font-black">
                          <div className="text-[10px] text-emerald-100">Payable</div>
                          <div className="text-sm">৳{simResult.finalPrice}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* 1-Week Retention Policy & Maintenance Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#071626] border border-cyan-100 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-cyan-600" />
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  1-Week Rolling Data Retention Policy (Database Optimization)
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                Total exam records saved: <b className="text-slate-800 dark:text-slate-200 font-mono">{retentionStats?.totalResults || 0}</b>. Records older than 7-day retention window: <b className="text-amber-600 font-mono">{retentionStats?.olderThanRetentionWindow || 0}</b>. Running cleanup safely purges old guest attempts to keep the platform fast.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePurgeGuestData}
              disabled={isPurgingData}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap self-start md:self-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPurgingData ? 'animate-spin' : ''}`} />
              <span>{isPurgingData ? 'Purging...' : 'Purge 7-Day Old Guest Records'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. EDIT SCHEDULED EXAM MODAL */}
      {/* =================================================================== */}
      {editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <Pencil className="w-5 h-5 text-cyan-600" />
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  Edit Scheduled Exam
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExam} className="p-6 overflow-y-auto space-y-4">
              {/* Target Student Category / Access Level */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-300 dark:border-amber-700/60 space-y-2">
                <label className="block text-xs font-black text-slate-800 dark:text-slate-100">
                  Target Student Category &amp; Access Permissions *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditExamAccessType('paid_only')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      editExamAccessType === 'paid_only'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <span>Paid Students Only</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
                          PRO
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        Exclusively for paid students. Free students will not see this in custom exams.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditExamAccessType('all')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      editExamAccessType === 'all'
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                        <span>All Students (Free &amp; Public)</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-cyan-100 dark:bg-cyan-900 text-cyan-800 dark:text-cyan-200">
                          FREE
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        Open for all candidates and visible on the public custom exam list.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Exam Title *
                </label>
                <input
                  type="text"
                  required
                  value={editExamTitle}
                  onChange={(e) => setEditExamTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Exam Description
                </label>
                <textarea
                  rows={2}
                  value={editExamDesc}
                  onChange={(e) => setEditExamDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Subjects Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Exam Subjects
                </label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((sub) => {
                    const isSelected = editExamSubjects.includes(sub.name);
                    return (
                      <button
                        type="button"
                        key={sub.id}
                        onClick={() => {
                          setEditExamSubjects((prev) =>
                            isSelected ? prev.filter((s) => s !== sub.name) : [...prev, sub.name]
                          );
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500 text-white border-cyan-500 shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-400'
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Question Count
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={editExamQCount}
                    onChange={(e) => setEditExamQCount(parseInt(e.target.value) || 20)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={editExamTimeMins}
                    onChange={(e) => setEditExamTimeMins(parseInt(e.target.value) || 20)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editExamStartTime}
                    onChange={(e) => setEditExamStartTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    End Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editExamEndTime}
                    onChange={(e) => setEditExamEndTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Negative Marking per Wrong Answer
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={editExamNegativeMarking}
                  onChange={(e) => setEditExamNegativeMarking(parseFloat(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingExam(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingExam}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00C0F0] to-[#00A86B] hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingExam ? 'Saving...' : 'Save Exam Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 6. EDIT SUBJECT MODAL */}
      {/* =================================================================== */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-cyan-600" />
                <h3 className="font-black text-base text-slate-900 dark:text-white">
                  Edit Subject
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSubject(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={editSubName}
                  onChange={(e) => setEditSubName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  value={editSubCode}
                  onChange={(e) => setEditSubCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editSubDesc}
                  onChange={(e) => setEditSubDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSubject(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSub}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSub ? 'Saving...' : 'Save Subject'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 7. EDIT TOPIC MODAL */}
      {/* =================================================================== */}
      {editingTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#071626] rounded-3xl border border-cyan-100 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-base text-slate-900 dark:text-white">
                  Edit Topic
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTopic(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Parent Subject *
                </label>
                <select
                  value={editTopicSubjectId}
                  onChange={(e) => setEditTopicSubjectId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Topic Name *
                </label>
                <input
                  type="text"
                  required
                  value={editTopicName}
                  onChange={(e) => setEditTopicName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editTopicDesc}
                  onChange={(e) => setEditTopicDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingTopic(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingTopic}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingTopic ? 'Saving...' : 'Save Topic'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 8. RESTRICT USER DURATION MODAL */}
      {/* =================================================================== */}
      {selectedUserForRestrict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-[#071626] rounded-3xl border border-amber-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-amber-100 dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                  <Timer className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    Timed Account Restriction
                  </h3>
                  <p className="text-[11px] text-slate-500">Temporarily restrict exam participation</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserForRestrict(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRestrict} className="p-6 overflow-y-auto space-y-4">
              {/* User Identity Info */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                <img
                  src={
                    selectedUserForRestrict.image ||
                    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(selectedUserForRestrict.avatarSeed || selectedUserForRestrict.name)}`
                  }
                  alt={selectedUserForRestrict.name}
                  className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {selectedUserForRestrict.name}
                  </div>
                  <div className="text-xs text-slate-500 font-mono truncate">
                    {selectedUserForRestrict.email}
                  </div>
                </div>
              </div>

              {/* Duration Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Select Restriction Duration
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '1 Hour', hours: 1 },
                    { label: '6 Hours', hours: 6 },
                    { label: '24 Hours (1 Day)', hours: 24 },
                    { label: '3 Days', hours: 72 },
                    { label: '7 Days (1 Week)', hours: 168 },
                    { label: '30 Days', hours: 720 },
                  ].map((dur) => (
                    <button
                      key={dur.hours}
                      type="button"
                      onClick={() => setRestrictDurationHours(dur.hours)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        restrictDurationHours === dur.hours
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {dur.label}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => setRestrictDurationHours(-1)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      restrictDurationHours === -1
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Custom Date &amp; Time
                  </button>
                </div>

                {restrictDurationHours === -1 && (
                  <div className="mt-2">
                    <input
                      type="datetime-local"
                      required
                      value={restrictCustomDate}
                      onChange={(e) => setRestrictCustomDate(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-amber-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>

              {/* Restriction Reason */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Reason for Restriction *
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'Unfair means in live exam',
                    'Multiple duplicate accounts',
                    'Inappropriate forum conduct',
                    'Temporary policy review'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRestrictReason(preset)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-100 hover:text-amber-800 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  required
                  value={restrictReason}
                  onChange={(e) => setRestrictReason(e.target.value)}
                  placeholder="Explain why this account is restricted..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedUserForRestrict(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRestrictingUser}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Timer className="w-4 h-4" />
                  <span>{isRestrictingUser ? 'Applying Restriction...' : 'Apply Timed Restriction'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 9. DISABLE USER MODAL */}
      {/* =================================================================== */}
      {selectedUserForDisable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#071626] rounded-3xl border border-rose-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-rose-100 dark:border-slate-800 flex items-center justify-between bg-rose-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    Deactivate Account
                  </h3>
                  <p className="text-[11px] text-slate-500">Block sign-in and platform usage</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserForDisable(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDisable} className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Permanent Disciplinary Suspension</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Deactivating <b>{selectedUserForDisable.name}</b> ({selectedUserForDisable.email}) will immediately revoke session tokens and prevent login until reactivated.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Deactivation *
                </label>
                <textarea
                  rows={3}
                  required
                  value={disableReason}
                  onChange={(e) => setDisableReason(e.target.value)}
                  placeholder="Provide reason for deactivating this account..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedUserForDisable(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDisablingUser}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Ban className="w-4 h-4" />
                  <span>{isDisablingUser ? 'Deactivating...' : 'Deactivate Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 10. EDIT USER PROFILE MODAL */}
      {/* =================================================================== */}
      {selectedUserForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-[#071626] rounded-3xl border border-purple-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-purple-100 dark:border-slate-800 flex items-center justify-between bg-purple-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 flex items-center justify-center">
                  <UserCog className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    Edit Candidate Profile &amp; Role
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono truncate max-w-[260px]">
                    {selectedUserForEdit.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserForEdit(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    System Role *
                  </label>
                  {!isCurrentUserSuperAdmin && (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Super Admin Only
                    </span>
                  )}
                </div>
                <select
                  value={editUserRole}
                  disabled={!isCurrentUserSuperAdmin}
                  onChange={(e: any) => setEditUserRole(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm focus:ring-2 focus:ring-purple-500 font-bold ${
                    !isCurrentUserSuperAdmin ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''
                  }`}
                >
                  <option value="candidate">User (Standard Candidate)</option>
                  <option value="admin">Administrator</option>
                </select>
                {!isCurrentUserSuperAdmin && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Only Super Admin (<code>junayedahmednipun@gmail.com</code>) can change roles. Other admins cannot modify roles.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Exam
                </label>
                <input
                  type="text"
                  value={editUserTargetExam}
                  onChange={(e) => setEditUserTargetExam(e.target.value)}
                  placeholder="e.g. Bangladesh Bank Senior Officer (IT)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Institution or Organization
                </label>
                <input
                  type="text"
                  value={editUserOrg}
                  onChange={(e) => setEditUserOrg(e.target.value)}
                  placeholder="e.g. University / Department / Company"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Internal Administrative Notes
                </label>
                <textarea
                  rows={2}
                  value={editUserNotes}
                  onChange={(e) => setEditUserNotes(e.target.value)}
                  placeholder="Private admin notes regarding this candidate..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedUserForEdit(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingUserEdit}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingUserEdit ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 8. CREATE / EDIT SUBSCRIPTION OFFER MODAL */}
      {/* =================================================================== */}
      {isOfferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white dark:bg-[#071626] rounded-3xl border border-rose-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-rose-50/50 dark:bg-rose-950/20">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  {editingOffer ? 'Edit Subscription Offer' : 'Create New Subscription / Course Offer'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOfferModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Package Title *
                </label>
                <input
                  type="text"
                  required
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="e.g. 1-Month IT Officer Pro Pass"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={offerDesc}
                  onChange={(e) => setOfferDesc(e.target.value)}
                  placeholder="Brief summary of package syllabus, objectives and advantages..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Highlight Tag / Badge
                  </label>
                  <input
                    type="text"
                    value={offerTag}
                    onChange={(e) => setOfferTag(e.target.value)}
                    placeholder="e.g. Most Popular, Special Offer"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Badge Color
                  </label>
                  <select
                    value={offerBadgeColor}
                    onChange={(e) => setOfferBadgeColor(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                  >
                    <option value="cyan">Cyan</option>
                    <option value="emerald">Emerald</option>
                    <option value="purple">Purple</option>
                    <option value="amber">Amber</option>
                    <option value="rose">Rose</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Regular Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offerRegularPrice}
                    onChange={(e) => setOfferRegularPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Offer Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offerOfferPrice}
                    onChange={(e) => setOfferOfferPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold text-rose-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={offerDurationDays}
                    onChange={(e) => {
                      const days = Number(e.target.value);
                      setOfferDurationDays(days);
                      if (days === 30) setOfferDurationLabel('1 Month (30 Days)');
                      else if (days === 90) setOfferDurationLabel('3 Months (90 Days)');
                      else if (days === 365) setOfferDurationLabel('1 Year (365 Days)');
                      else setOfferDurationLabel(`${days} Days`);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Daily Exam Limit
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offerExamLimit}
                    onChange={(e) => setOfferExamLimit(Number(e.target.value))}
                    placeholder="0 = Unlimited"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-400">0 = Unlimited</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Duration Text Label
                </label>
                <input
                  type="text"
                  value={offerDurationLabel}
                  onChange={(e) => setOfferDurationLabel(e.target.value)}
                  placeholder="e.g. 1 Month (30 Days), 3 Months, Lifetime"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={offerFeaturesText}
                  onChange={(e) => setOfferFeaturesText(e.target.value)}
                  placeholder="Unlimited mock tests across all IT subjects&#10;Topic tests based on past exam question trends&#10;Smart negative marking &amp; timer&#10;Downloadable &amp; printable PDF exam sets"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-sans leading-relaxed focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* Publish State Switch */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Live Publish Status (Publish on Web)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {offerIsPublished
                      ? 'Offer is immediately visible to students on the public website.'
                      : 'Offer is saved as a hidden draft (hidden from students).'}
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offerIsPublished}
                    onChange={(e) => setOfferIsPublished(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOfferModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingOffer}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingOffer ? 'Saving...' : offerIsPublished ? 'Save & Publish' : 'Save Draft'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 9. CREATE / EDIT PROMO CODE MODAL */}
      {/* =================================================================== */}
      {isPromoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-[#071626] rounded-3xl border border-amber-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/20">
              <div className="flex items-center gap-2.5">
                <Gift className="w-5 h-5 text-amber-500" />
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  {editingPromo ? 'Edit Promo Code' : 'Create New Promo Code'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPromoModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePromo} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Promo Code (Uppercase) *
                </label>
                <input
                  type="text"
                  required
                  value={promoCodeStr}
                  onChange={(e) => setPromoCodeStr(e.target.value.toUpperCase())}
                  placeholder="e.g. ITPREP50, WELCOME100, EID2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-mono font-black tracking-wider focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={promoDiscountType}
                    onChange={(e) => setPromoDiscountType(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (৳)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Discount Amount {promoDiscountType === 'percentage' ? '(%)' : '(৳)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={promoDiscountValue}
                    onChange={(e) => setPromoDiscountValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Expiration Date
                  </label>
                  <input
                    type="date"
                    value={promoValidUntil}
                    onChange={(e) => setPromoValidUntil(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Max Usage Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={promoUsageLimit}
                    onChange={(e) => setPromoUsageLimit(Number(e.target.value))}
                    placeholder="e.g. 500"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Internal Notes
                </label>
                <input
                  type="text"
                  value={promoNotes}
                  onChange={(e) => setPromoNotes(e.target.value)}
                  placeholder="e.g. Early Bird 50% discount campaign"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Keep Code Active
                  </div>
                  <div className="text-[11px] text-slate-500">
                    If disabled, candidates will not be able to apply this code.
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoIsActive}
                    onChange={(e) => setPromoIsActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPromoModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPromo}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingPromo ? 'Saving...' : 'Save Promo Code'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
