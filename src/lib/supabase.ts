import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isPlaceholderAnonKey, isSafeSupabaseUrl } from '../services/supabaseMappers';
import type { Database } from '../types/database';

/**
 * Browser-safe Supabase client configuration.
 *
 * SECURITY:
 * - Reads ONLY Vite public variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).
 * - Never reads or embeds service-role keys, database passwords, or private secrets.
 * - Returns `null` when env vars are missing or still placeholders so Stage 1 demo mode
 *   continues to work seamlessly without fake backend sessions.
 */
const supabaseUrl =
  typeof import.meta.env !== 'undefined'
    ? (import.meta.env.VITE_SUPABASE_URL as string | undefined)
    : undefined;
const supabaseAnonKey =
  typeof import.meta.env !== 'undefined'
    ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
    : undefined;

const validUrl = isSafeSupabaseUrl(supabaseUrl);
const validKey = !isPlaceholderAnonKey(supabaseAnonKey);

export const isSupabaseConfigured: boolean = validUrl && validKey;

export interface SupabaseConfigStatus {
  configured: boolean;
  hasValidUrl: boolean;
  hasPublishableKey: boolean;
  mode: 'supabase' | 'demo-local';
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  return {
    configured: isSupabaseConfigured,
    hasValidUrl: validUrl,
    hasPublishableKey: validKey,
    mode: isSupabaseConfigured ? 'supabase' : 'demo-local',
  };
}

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl!.trim(), supabaseAnonKey!.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;
