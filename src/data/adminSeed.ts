import type { AdminBanner, AdminUserRecord, AdSlotConfig } from '../types';

export const INITIAL_ADMIN_BANNERS: AdminBanner[] = [
  {
    id: 'banner-1',
    title: 'Luit at Dawn — Featured Premiere (DEMO)',
    movieId: 'as-river-of-dawn',
    subtitle: 'Celebrating Assamese river storytelling across Northeast India.',
    isActive: true,
    priority: 1,
  },
  {
    id: 'banner-2',
    title: 'Rain Over Colaba — Noir Spotlight (DEMO)',
    movieId: 'hi-rain-over-colaba',
    subtitle: 'Late-night Hindi mystery crafted for big-screen viewing.',
    isActive: true,
    priority: 2,
  },
  {
    id: 'banner-3',
    title: 'Meridian Station — Sci-Fi Mystery (DEMO)',
    movieId: 'en-meridian-station',
    subtitle: 'Prestige coastal drama from our English catalogue.',
    isActive: true,
    priority: 3,
  },
];

export const INITIAL_AD_SLOTS: AdSlotConfig[] = [
  {
    id: 'ad-pre-roll',
    name: 'Pre-Roll Video Slot (Free Movies)',
    placement: 'pre-roll',
    enabled: true,
    skipAfterSeconds: 5,
    providerStatus: 'Not connected (Stage 2/3 integration)',
  },
  {
    id: 'ad-mid-roll',
    name: 'Mid-Roll Break Slot (Free Longform)',
    placement: 'mid-roll',
    enabled: false,
    skipAfterSeconds: 10,
    providerStatus: 'Not connected (Stage 2/3 integration)',
  },
  {
    id: 'ad-pause',
    name: 'Pause Screen Companion Slot',
    placement: 'pause-screen',
    enabled: true,
    skipAfterSeconds: 0,
    providerStatus: 'Not connected (Stage 2/3 integration)',
  },
  {
    id: 'ad-browse',
    name: 'Free Catalogue House Banner',
    placement: 'browse-banner',
    enabled: true,
    skipAfterSeconds: 0,
    providerStatus: 'Not connected (Stage 2/3 integration)',
  },
];

export const INITIAL_DEMO_USERS: AdminUserRecord[] = [
  {
    id: 'usr-demo-1',
    name: 'Ananya Barman (Demo)',
    email: 'ananya.demo@cinesetu.example',
    plan: 'yearly',
    region: 'Guwahati, Assam',
    joinedDate: '2026-09-14',
    status: 'Active',
  },
  {
    id: 'usr-demo-2',
    name: 'Arjun Deshmukh (Demo)',
    email: 'arjun.demo@cinesetu.example',
    plan: 'monthly',
    region: 'Mumbai, Maharashtra',
    joinedDate: '2026-10-02',
    status: 'Active',
  },
  {
    id: 'usr-demo-3',
    name: 'Rituraj Saikia (Demo)',
    email: 'rituraj.demo@cinesetu.example',
    plan: 'free',
    region: 'Dibrugarh, Assam',
    joinedDate: '2026-11-18',
    status: 'Active',
  },
  {
    id: 'usr-demo-4',
    name: 'Maya Subramanian (Demo)',
    email: 'maya.demo@cinesetu.example',
    plan: 'monthly',
    region: 'Bengaluru, Karnataka',
    joinedDate: '2026-11-29',
    status: 'Paused',
  },
  {
    id: 'usr-demo-5',
    name: 'Kangkan Bora (Demo)',
    email: 'kangkan.demo@cinesetu.example',
    plan: 'free',
    region: 'Jorhat, Assam',
    joinedDate: '2026-12-08',
    status: 'Active',
  },
];
