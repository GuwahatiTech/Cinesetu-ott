import type { PricingPlan } from '../types';

/**
 * Configurable pricing constants (Indian Rupees).
 * All plans are clearly labeled as demonstration plans until payment gateway
 * integration is connected in a later stage.
 */
export const PRICING_CONFIG = {
  currency: 'INR',
  currencySymbol: '₹',
  monthlyPriceInr: 149,
  yearlyPriceInr: 999,
  isDemoPricing: true,
  disclaimer:
    'Demonstration pricing only. No real billing, card processing, or payment gateway is connected in Stage 1.',
} as const;

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free Plan',
    audience: 'For casual discovery',
    priceInr: 0,
    billingCycle: 'forever',
    billingLabel: 'Ad-supported',
    description:
      'Start watching selected English, Hindi, and Assamese demo catalogue entries supported by configurable ad placements.',
    features: [
      'Selected FREE movies across all 3 languages',
      'Standard catalogue access and My List',
      'Advertising-supported playback interface',
      'Basic search and genre exploration',
    ],
    highlighted: false,
    ctaLabel: 'Continue Free',
  },
  {
    id: 'monthly',
    name: 'Monthly Premium',
    audience: 'For regular film viewers',
    priceInr: PRICING_CONFIG.monthlyPriceInr,
    billingCycle: 'month',
    billingLabel: 'Per month · Cancel anytime (Demo)',
    description:
      'Unlock the complete hybrid catalogue with ad-free premium viewing and multi-language subtitle preferences.',
    features: [
      'Full Premium catalogue (English, Hindi & Assamese)',
      'HD streaming where licensed source is available',
      'Multiple subtitle and audio track selections',
      'Ad-free premium playback experience',
    ],
    highlighted: true,
    ctaLabel: 'Upgrade Now',
  },
  {
    id: 'yearly',
    name: 'Yearly Premium',
    audience: 'For families & cinephiles',
    priceInr: PRICING_CONFIG.yearlyPriceInr,
    billingCycle: 'year',
    billingLabel: 'Per year · Annual billing (Demo)',
    description:
      'Every Monthly Premium privilege consolidated into one lower annual rate for uninterrupted multilingual cinema.',
    features: [
      'All Monthly Premium benefits included',
      'Annual billing with significant yearly savings',
      'Early showcase access to Assamese premieres',
      'Priority playback profile & watch history sync (Stage 2)',
    ],
    highlighted: false,
    ctaLabel: 'Upgrade Now',
  },
];

export const PLAN_COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  monthly: string;
  yearly: string;
}> = [
  {
    feature: 'Free catalogue movies',
    free: 'Included',
    monthly: 'Included',
    yearly: 'Included',
  },
  {
    feature: 'Premium catalogue access',
    free: 'Locked',
    monthly: 'Full access',
    yearly: 'Full access',
  },
  {
    feature: 'Advertising on Premium titles',
    free: 'Ad-supported',
    monthly: 'Ad-free',
    yearly: 'Ad-free',
  },
  {
    feature: 'Streaming quality target',
    free: 'Standard',
    monthly: 'HD (when available)',
    yearly: 'HD (when available)',
  },
  {
    feature: 'Subtitle languages',
    free: 'Primary',
    monthly: 'Multiple tracks',
    yearly: 'Multiple tracks',
  },
  {
    feature: 'Billing cadence',
    free: '₹0',
    monthly: `₹${PRICING_CONFIG.monthlyPriceInr} / month`,
    yearly: `₹${PRICING_CONFIG.yearlyPriceInr} / year`,
  },
];
