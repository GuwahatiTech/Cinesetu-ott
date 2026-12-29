/**
 * Pure TypeScript registry mapping all 30 fictional demo movie IDs to the
 * exact bundled artwork asset keys used in Stage 1 (`src/data/movies.ts`).
 *
 * Kept free of binary `.jpg` imports so Node unit tests can validate every
 * entry without Vite transforms. Browser/Vite code resolves keys to bundled
 * asset URLs via `src/assets/demoArtwork.ts`.
 */
export type DemoArtworkKey =
  | 'brahmaputra_dawn'
  | 'tea_garden_twilight'
  | 'mumbai_noir'
  | 'desert_epic'
  | 'coastal_observatory'
  | 'alpine_bridge';

export interface DemoMovieArtworkEntry {
  poster: DemoArtworkKey | '';
  backdrop: DemoArtworkKey;
}

export const DEMO_ARTWORK_KEYS_BY_MOVIE_ID: Record<string, DemoMovieArtworkEntry> = {
  // Assamese Cinema (10)
  'as-river-of-dawn': { poster: 'brahmaputra_dawn', backdrop: 'brahmaputra_dawn' },
  'as-lanterns-of-dibrugarh': { poster: 'tea_garden_twilight', backdrop: 'tea_garden_twilight' },
  'as-golden-barge': { poster: '', backdrop: 'brahmaputra_dawn' },
  'as-echoes-kaziranga': { poster: '', backdrop: 'tea_garden_twilight' },
  'as-monsoon-courtyard': { poster: '', backdrop: 'tea_garden_twilight' },
  'as-whispers-jorhat': { poster: '', backdrop: 'brahmaputra_dawn' },
  'as-silk-loom': { poster: '', backdrop: 'brahmaputra_dawn' },
  'as-red-highway': { poster: '', backdrop: 'alpine_bridge' },
  'as-paper-birds': { poster: '', backdrop: 'tea_garden_twilight' },
  'as-winter-letters': { poster: '', backdrop: 'brahmaputra_dawn' },

  // Hindi Cinema (10)
  'hi-rain-over-colaba': { poster: 'mumbai_noir', backdrop: 'mumbai_noir' },
  'hi-fort-of-sand': { poster: 'desert_epic', backdrop: 'desert_epic' },
  'hi-old-delhi-tiffin': { poster: '', backdrop: 'desert_epic' },
  'hi-shimla-postbox': { poster: '', backdrop: 'alpine_bridge' },
  'hi-varanasi-gully': { poster: '', backdrop: 'desert_epic' },
  'hi-banyan-house': { poster: '', backdrop: 'mumbai_noir' },
  'hi-metro-run': { poster: '', backdrop: 'mumbai_noir' },
  'hi-black-and-white-stage': { poster: '', backdrop: 'mumbai_noir' },
  'hi-monsoon-notes': { poster: '', backdrop: 'tea_garden_twilight' },
  'hi-desert-songline': { poster: '', backdrop: 'desert_epic' },

  // English Cinema (10)
  'en-meridian-station': { poster: 'coastal_observatory', backdrop: 'coastal_observatory' },
  'en-gorge-crossing': { poster: 'alpine_bridge', backdrop: 'alpine_bridge' },
  'en-harbour-bakery': { poster: '', backdrop: 'coastal_observatory' },
  'en-quiet-attic': { poster: '', backdrop: 'coastal_observatory' },
  'en-clockwork-fox': { poster: '', backdrop: 'alpine_bridge' },
  'en-glass-diplomat': { poster: '', backdrop: 'coastal_observatory' },
  'en-two-weeks-lisbon': { poster: '', backdrop: 'desert_epic' },
  'en-deep-fjord': { poster: '', backdrop: 'coastal_observatory' },
  'en-harbor-heist': { poster: '', backdrop: 'alpine_bridge' },
  'en-orchard-year': { poster: '', backdrop: 'tea_garden_twilight' },
};

export function resolveArtworkUrlWithMap(
  movieId: string,
  variant: 'poster' | 'backdrop',
  currentUrl: string | null | undefined,
  assetLookup: Readonly<Record<DemoArtworkKey, string>>,
  isDemoContent = true
): string {
  const trimmed = typeof currentUrl === 'string' ? currentUrl.trim() : '';
  if (trimmed) {
    return trimmed;
  }
  if (!isDemoContent) {
    return '';
  }
  const entry = DEMO_ARTWORK_KEYS_BY_MOVIE_ID[movieId];
  if (!entry) {
    return '';
  }
  const key = entry[variant];
  if (!key) {
    return '';
  }
  return assetLookup[key] ?? '';
}
