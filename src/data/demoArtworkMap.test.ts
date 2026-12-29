import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_MOVIES } from './movies';
import {
  DEMO_ARTWORK_KEYS_BY_MOVIE_ID,
  resolveArtworkUrlWithMap,
  type DemoArtworkKey,
} from './demoArtworkMap';

const FAKE_ASSETS: Record<DemoArtworkKey, string> = {
  brahmaputra_dawn: '/assets/hero_brahmaputra_dawn_1798482938885.jpg',
  tea_garden_twilight: '/assets/assam_tea_twilight_1798482941113.jpg',
  mumbai_noir: '/assets/hindi_mumbai_noir_1798482940162.jpg',
  desert_epic: '/assets/hindi_desert_epic_1798482940377.jpg',
  coastal_observatory: '/assets/english_coastal_observatory_1798482942986.jpg',
  alpine_bridge: '/assets/english_alpine_bridge_1798482940219.jpg',
};

const FILE_BY_KEY: Record<DemoArtworkKey, string> = {
  brahmaputra_dawn: 'hero_brahmaputra_dawn_1798482938885.jpg',
  tea_garden_twilight: 'assam_tea_twilight_1798482941113.jpg',
  mumbai_noir: 'hindi_mumbai_noir_1798482940162.jpg',
  desert_epic: 'hindi_desert_epic_1798482940377.jpg',
  coastal_observatory: 'english_coastal_observatory_1798482942986.jpg',
  alpine_bridge: 'english_alpine_bridge_1798482940219.jpg',
};

describe('demoArtworkMap', () => {
  it('covers all 30 demo movies with exact 1:1 poster and backdrop parity', () => {
    assert.equal(DEMO_MOVIES.length, 30);
    assert.equal(Object.keys(DEMO_ARTWORK_KEYS_BY_MOVIE_ID).length, 30);

    for (const movie of DEMO_MOVIES) {
      const entry = DEMO_ARTWORK_KEYS_BY_MOVIE_ID[movie.id];
      assert.ok(entry, `Missing artwork fallback entry for movie "${movie.id}"`);

      if (movie.poster === '') {
        assert.equal(entry.poster, '', `Expected empty poster fallback for "${movie.id}"`);
      } else {
        assert.ok(entry.poster, `Expected non-empty poster fallback for "${movie.id}"`);
        assert.ok(
          movie.poster.endsWith(FILE_BY_KEY[entry.poster]),
          `Poster mismatch for "${movie.id}": ${movie.poster} vs ${entry.poster}`
        );
      }

      assert.ok(
        movie.backdrop.endsWith(FILE_BY_KEY[entry.backdrop]),
        `Backdrop mismatch for "${movie.id}": ${movie.backdrop} vs ${entry.backdrop}`
      );
    }
  });

  it('uses fallback only when URL is empty and movie is demo content', () => {
    assert.equal(
      resolveArtworkUrlWithMap('as-river-of-dawn', 'poster', '', FAKE_ASSETS, true),
      FAKE_ASSETS.brahmaputra_dawn
    );
    assert.equal(
      resolveArtworkUrlWithMap('as-golden-barge', 'backdrop', '   ', FAKE_ASSETS, true),
      FAKE_ASSETS.brahmaputra_dawn
    );
    assert.equal(
      resolveArtworkUrlWithMap('as-golden-barge', 'poster', '', FAKE_ASSETS, true),
      ''
    );
    // Remote Supabase HTTPS URL takes precedence over fallback.
    assert.equal(
      resolveArtworkUrlWithMap(
        'as-river-of-dawn',
        'poster',
        'https://cdn.example.com/custom-poster.jpg',
        FAKE_ASSETS,
        true
      ),
      'https://cdn.example.com/custom-poster.jpg'
    );
    // Non-demo movie with empty URL must not receive another film's demo still.
    assert.equal(
      resolveArtworkUrlWithMap('as-river-of-dawn', 'backdrop', '', FAKE_ASSETS, false),
      ''
    );
    assert.equal(
      resolveArtworkUrlWithMap('unknown-movie', 'backdrop', '', FAKE_ASSETS, true),
      ''
    );
  });
});
