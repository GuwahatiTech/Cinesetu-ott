import { AlertTriangle } from 'lucide-react';
import { PricingCard } from '../../components/subscription/PricingCard';
import { PLAN_COMPARISON_ROWS, PRICING_CONFIG, PRICING_PLANS } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import { calculateYearlySavingsPercent } from '../../utils/format';

export function PricingPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { demoPlan, setDemoPlan } = useApp();
  const yearlySavings = calculateYearlySavingsPercent(
    PRICING_CONFIG.monthlyPriceInr,
    PRICING_CONFIG.yearlyPriceInr
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-12">
      <div className="space-y-3 text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#dc2626]">
          Demonstration Subscription Plans (INR)
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
          Simple Hybrid Plans
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#a3a3a3]">
          Watch selected English, Hindi, and Assamese movies free with ads, or switch to an
          ad-free Premium demonstration plan to preview gated content flows.
        </p>
      </div>

      {/* Explicit Demo Pricing Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs leading-relaxed text-amber-200/90 max-w-3xl mx-auto">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
        <p>
          <span className="font-semibold text-amber-100">Demo Plans Only:</span>{' '}
          {PRICING_CONFIG.disclaimer} Selecting a plan toggles a local preview state only.
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {PRICING_PLANS.map((plan) => (
          <PricingCard
            key={plan.id}
            plan={plan}
            isCurrent={demoPlan === plan.id}
            savingsPercent={plan.id === 'yearly' ? yearlySavings : 0}
            onSelect={(selected) => setDemoPlan(selected.id)}
          />
        ))}
      </div>

      {/* Feature Comparison Matrix */}
      <section className="space-y-5 pt-4">
        <h2 className="font-display text-2xl font-semibold text-white">Compare Plan Access</h2>
        <div className="overflow-x-auto rounded-xl border border-[#262626] bg-[#121212]">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#262626] text-xs uppercase tracking-[0.06em] text-[#a3a3a3]">
                <th className="px-5 py-4 font-medium">Feature</th>
                <th className="px-5 py-4 font-medium">Free Plan</th>
                <th className="px-5 py-4 font-medium text-white">Monthly Premium</th>
                <th className="px-5 py-4 font-medium">Yearly Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1f1f]">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-[#171717]/70 transition-colors">
                  <td className="px-5 py-3.5 text-[#e5e5e5]">{row.feature}</td>
                  <td className="px-5 py-3.5 text-[#a3a3a3] tabular-nums">{row.free}</td>
                  <td className="px-5 py-3.5 font-medium text-white tabular-nums">{row.monthly}</td>
                  <td className="px-5 py-3.5 text-[#e5e5e5] tabular-nums">{row.yearly}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-[#a3a3a3]">
        <button
          type="button"
          onClick={() => onNavigate('/free')}
          className="hover:text-white underline underline-offset-4 cursor-pointer"
        >
          Browse Free Movies
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onNavigate('/premium')}
          className="hover:text-white underline underline-offset-4 cursor-pointer"
        >
          Browse Premium Movies
        </button>
      </div>
    </div>
  );
}
