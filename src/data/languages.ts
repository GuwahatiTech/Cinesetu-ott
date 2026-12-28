import type { LanguageCode, LanguageInfo } from '../types';

export const LANGUAGES: LanguageInfo[] = [
  {
    code: 'english',
    name: 'English',
    nativeLabel: 'English Cinema',
    headline: 'Global English Cinema',
    description:
      'Explore Hollywood spectacles, British character dramas, and acclaimed international English feature films curated for Indian viewers.',
    heroImage: '/src/assets/images/english_coastal_observatory_1798482942986.jpg',
    subCategories: ['Hollywood', 'British', 'International'],
  },
  {
    code: 'hindi',
    name: 'Hindi',
    nativeLabel: 'हिन्दी सिनेमा',
    headline: 'Hindi Cinema & Classics',
    description:
      'From contemporary Bollywood stories to bold independent films and restored Hindi classics — exclusively Hindi titles with zero catalogue mixing.',
    heroImage: '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg',
    subCategories: ['Bollywood', 'Independent', 'Classics'],
  },
  {
    code: 'assamese',
    name: 'Assamese',
    nativeLabel: 'অসমীয়া চলচ্চিত্ৰ',
    headline: 'Assamese Cinema & Northeast Voices',
    description:
      'Dedicated home for Assamese feature films, treasured classics, festival award-winners, and fresh independent releases from Assam and the Brahmaputra valley.',
    heroImage: '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg',
    subCategories: [
      'Feature Films',
      'Classics',
      'New Releases',
      'Independent',
      'Family Entertainment',
      'Award-Winning',
    ],
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageInfo> = {
  english: LANGUAGES[0],
  hindi: LANGUAGES[1],
  assamese: LANGUAGES[2],
};

export function getLanguageLabel(code: LanguageCode): string {
  return LANGUAGE_MAP[code]?.name ?? code;
}
