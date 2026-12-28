import { Check } from 'lucide-react';
import type { PricingPlan } from '../../types';
import { formatInr } from '../../utils/format';

interface PricingCardProps {
  plan: PricingPlan;
  isCurrent: boolean;
  onSelect: (plan: PricingPlan) => void;
  savingsPercent?: number;
}

export function PricingCard({
  plan,
  isCurrent,
  onSelect,
  savingsPercent = 0,
}: PricingCardProps) {
  return (
    <article
      className={`flex flex-col rounded-xl border p-6 sm:p-7 transition-colors ${
        plan.highlighted
          ? 'border-[#dc2626] bg-[#171717]'
          : 'border-[#282828] bg-[#121212]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#a3a3a3]">{plan.audience}</p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-white">{plan.name}</h3>
        </div>
        {plan.id === 'yearly' && savingsPercent > 0 && (
          <span className="text-xs font-medium text-emerald-400 tabular-nums whitespace-nowrap">
            Save {savingsPercent}%
          </span>
        )}
      </div>

      <div className="mt-6 flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-bold tabular-nums text-white">
          {formatInr(plan.priceInr)}
        </span>
        <span className="text-xs text-[#a3a3a3]">{plan.billingLabel}</span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[#b5b5b5]">{plan.description}</p>

      <ul className="mt-6 flex-1 space-y-3 border-t border-[#242424] pt-6 text-sm text-[#e5e5e5]">
        {plan.features.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" aria-hidden="true" />
            <span>{feat}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onSelect(plan)}
        disabled={isCurrent}
        className={`mt-8 w-full rounded-md px-5 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
          isCurrent
            ? 'border border-[#323232] bg-[#202020] text-[#a3a3a3] cursor-default'
            : plan.highlighted
              ? 'bg-[#dc2626] text-white hover:bg-[#b91c1c] cursor-pointer'
              : 'border border-[#3a3a3a] bg-[#1b1b1b] text-white hover:bg-white hover:text-black cursor-pointer'
        }`}
      >
        {isCurrent ? 'Active Demo Plan' : plan.ctaLabel}
      </button>
    </article>
  );
}
