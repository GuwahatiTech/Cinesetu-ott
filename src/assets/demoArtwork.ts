import brahmaputraDawn from './images/hero_brahmaputra_dawn_1798482938885.jpg';
import teaGardenTwilight from './images/assam_tea_twilight_1798482941113.jpg';
import mumbaiNoir from './images/hindi_mumbai_noir_1798482940162.jpg';
import desertEpic from './images/hindi_desert_epic_1798482940377.jpg';
import coastalObservatory from './images/english_coastal_observatory_1798482942986.jpg';
import alpineBridge from './images/english_alpine_bridge_1798482940219.jpg';
import {
  resolveArtworkUrlWithMap,
  type DemoArtworkKey,
} from '../data/demoArtworkMap';

/**
 * Static Vite-bundled ES imports for the 6 artwork images used across the
 * 30 fictional demo movies. Used only as a client-side fallback when
 * Supabase `poster_url` or `backdrop_url` is empty (`''`).
 */
export const DEMO_ARTWORK_ASSETS: Readonly<Record<DemoArtworkKey, string>> = {
  brahmaputra_dawn: brahmaputraDawn,
  tea_garden_twilight: teaGardenTwilight,
  mumbai_noir: mumbaiNoir,
  desert_epic: desertEpic,
  coastal_observatory: coastalObservatory,
  alpine_bridge: alpineBridge,
};

export function resolveDemoArtwork(
  movieId: string,
  variant: 'poster' | 'backdrop',
  currentUrl: string | null | undefined,
  isDemoContent = true
): string {
  return resolveArtworkUrlWithMap(
    movieId,
    variant,
    currentUrl,
    DEMO_ARTWORK_ASSETS,
    isDemoContent
  );
}
