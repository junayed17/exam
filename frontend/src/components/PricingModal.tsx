import React, { useState, useEffect } from 'react';
import {
  Crown,
  Sparkles,
  CheckCircle2,
  X,
  Gift,
  ArrowRight,
  Clock
} from 'lucide-react';
import { SubscriptionPlan } from '../types';
import { fetchSubscriptions, validatePromoCode } from '../utils/api';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlan?: (plan: SubscriptionPlan) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose }) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [isValidatingPromo, setIsValidatingPromo] = useState<boolean>(false);
  const [appliedPromo, setAppliedPromo] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      loadPublishedPlans();
    }
  }, [isOpen]);

  const loadPublishedPlans = async () => {
    setIsLoading(true);
    try {
      const data = await fetchSubscriptions(true); // only published
      setPlans(data);
      if (data.length > 0) {
        setSelectedPlanId(data[0].id);
      }
    } catch {
      // fallback
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeInput.trim() || !selectedPlan) return;

    setIsValidatingPromo(true);
    try {
      const res = await validatePromoCode(promoCodeInput.trim(), selectedPlan.offerPrice);
      setAppliedPromo(res);
    } catch (err: any) {
      setAppliedPromo({
        valid: false,
        message: err.message || 'Failed to validate promo code',
      });
    } finally {
      setIsValidatingPromo(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white dark:bg-[#071626] rounded-3xl border border-rose-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-rose-50 via-slate-50 to-cyan-50 dark:from-slate-900/60 dark:to-cyan-950/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Crown className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  Subscription Plans &amp; Special Offers
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                  Offers Live
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Premium test packages for Bank and Government IT recruitment exams
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Free Beta Strategy Info Notice */}
          <div className="p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/60 text-xs text-cyan-900 dark:text-cyan-200 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">🎉 Launch Period: 100% Free Unlimited Mock Tests!</div>
              <p className="text-[11px] text-cyan-800/80 dark:text-cyan-300/80 leading-relaxed">
                Currently, you can practice all subjects, topics, and mock exams completely free (with a rolling 7-day data retention window). When commercial subscriptions launch, free tier accounts will be limited to 20 marks/day, while subscribers get unlimited access and full solutions.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading offers...</div>
          ) : plans.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Crown className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="font-bold text-sm text-slate-700 dark:text-slate-300">
                No Paid Offers Currently Active
              </div>
              <div className="text-xs text-slate-400">
                All candidates currently have 100% free unlimited access to practice exams.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => {
                const isSelected = selectedPlan?.id === plan.id;
                const savings =
                  plan.regularPrice > plan.offerPrice
                    ? Math.round(((plan.regularPrice - plan.offerPrice) / plan.regularPrice) * 100)
                    : 0;

                return (
                  <div
                    key={plan.id}
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      setAppliedPromo(null);
                    }}
                    className={`relative rounded-3xl p-5 border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-500 shadow-md ring-2 ring-rose-500/30'
                        : 'bg-white dark:bg-[#071626] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        {plan.tag ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            {plan.tag}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-mono">
                          {plan.durationLabel}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                          {plan.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {plan.description}
                        </p>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                        <div>
                          <div className="text-[10px] text-slate-400 font-medium">Plan Price</div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                              ৳{plan.offerPrice}
                            </span>
                            {plan.regularPrice > plan.offerPrice && (
                              <span className="text-xs text-slate-400 line-through font-mono">
                                ৳{plan.regularPrice}
                              </span>
                            )}
                          </div>
                        </div>

                        {savings > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {savings}% OFF
                          </span>
                        )}
                      </div>

                      {/* Daily Limit Badge */}
                      <div className="text-[11px] flex items-center gap-1.5 font-semibold text-purple-600 dark:text-purple-400">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{plan.examLimit === 0 ? 'Unlimited Mock Tests' : `Max ${plan.examLimit} Marks / Day`}</span>
                      </div>

                      {/* Feature Checklist */}
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
                        {plan.features.slice(0, 4).map((f, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div
                        className={`w-full py-2 rounded-xl text-xs font-bold text-center transition-all ${
                          isSelected
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isSelected ? '✓ Selected Plan' : 'Select Plan'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Interactive Promo Code Applicator */}
          {selectedPlan && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Apply Promo Code ({selectedPlan.title})
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Try: <code className="font-bold text-amber-600">ITPREP50</code> or <code className="font-bold text-amber-600">WELCOME100</code>
                </div>
              </div>

              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="ENTER PROMO CODE"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold tracking-wider"
                />
                <button
                  type="submit"
                  disabled={isValidatingPromo}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isValidatingPromo ? 'Applying...' : 'Apply Code'}
                </button>
              </form>

              {appliedPromo && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between animate-in fade-in duration-150 ${
                    appliedPromo.valid
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{appliedPromo.message}</span>
                  </div>

                  {appliedPromo.valid && (
                    <div className="font-mono text-right shrink-0 pl-3">
                      <span className="text-[10px] text-slate-500 line-through mr-1">৳{selectedPlan.offerPrice}</span>
                      <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">৳{appliedPromo.finalPrice}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            🔒 100% Secure Payment • Instant Automatic Plan Activation
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <span>Continue Free Practice</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
