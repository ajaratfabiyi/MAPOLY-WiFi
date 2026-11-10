import React from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { DATA_PLANS } from '../data/mockData';
import { DataPlan } from '../types';

interface DataPlansSectionProps {
  onSelectPlan: (plan: DataPlan) => void;
  onOpenVoucherRedeem?: () => void;
}

export const DataPlansSection: React.FC<DataPlansSectionProps> = ({
  onSelectPlan,
}) => {
  return (
    <section id="plans-section" className="py-16 sm:py-24 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
            Student Internet Bundles & Subscriptions
          </h2>
          <p className="text-base text-slate-600 mt-3 max-w-2xl mx-auto">
            Pay easily with your ATM debit card, instant bank transfer, or redeem physical scratch cards purchased on campus.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {DATA_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between border transition-all duration-200 relative ${
                plan.popular
                  ? 'border-emerald-500 shadow-xl shadow-emerald-500/10 ring-2 ring-emerald-500'
                  : 'border-slate-200 shadow-sm hover:shadow-md'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[11px] font-bold uppercase tracking-wider py-1 px-3 rounded-full shadow-sm">
                  Most Popular for Students
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-lg font-bold text-slate-900">{plan.title}</h3>
                </div>
                <p className="text-xs text-slate-500 min-h-[32px]">{plan.tagline}</p>

                {/* Price Display */}
                <div className="my-5 pb-5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
                      ₦{plan.priceNaira.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">/ {plan.validity}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="inline-flex items-center text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-mono">
                      {plan.duration} Unlimited
                    </span>
                    <span className="text-xs text-slate-400 font-mono">· {plan.speedLimit}</span>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-3 mb-6">
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                      <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onSelectPlan(plan)}
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  plan.popular
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 active:scale-[0.98]'
                    : 'bg-slate-900 hover:bg-slate-800 text-white active:scale-[0.98]'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Subscribe for ₦{plan.priceNaira.toLocaleString()}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
