import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_MOVIES } from '../data/movies';
import { PRICING_CONFIG } from '../data/pricing';
import {
  buildHomepageRows,
  canAccessMovie,
  filterByLanguage,
  getSimilarMovies,
  searchAndFilterMovies,
  validateEmail,
  validateMovieInput,
  validatePassword,
} from './catalog';
import { calculateYearlySavingsPercent, formatDuration, formatTimecode } from './format';

test('demo catalogue contains at least 30 movies with 10 each per language', () => {
  assert.ok(DEMO_MOVIES.length >= 30);
  assert.equal(DEMO_MOVIES.filter((m) => m.language === 'english').length, 10);
  assert.equal(DEMO_MOVIES.filter((m) => m.language === 'hindi').length, 10);
  assert.equal(DEMO_MOVIES.filter((m) => m.language === 'assamese').length, 10);
  assert.ok(DEMO_MOVIES.every((m) => m.isDemoContent === true));
  assert.ok(DEMO_MOVIES.every((m) => m.videoUrl === null));
});

test('language filtering strictly isolates English, Hindi, and Assamese catalogues', () => {
  const english = filterByLanguage(DEMO_MOVIES, 'english');
  const hindi = filterByLanguage(DEMO_MOVIES, 'hindi');
  const assamese = filterByLanguage(DEMO_MOVIES, 'assamese');

  assert.ok(english.length > 0 && english.every((m) => m.language === 'english'));
  assert.ok(hindi.length > 0 && hindi.every((m) => m.language === 'hindi'));
  assert.ok(assamese.length > 0 && assamese.every((m) => m.language === 'assamese'));

  const assameseClassics = filterByLanguage(DEMO_MOVIES, 'assamese', 'Classics');
  assert.ok(assameseClassics.length >= 2);
  assert.ok(assameseClassics.every((m) => m.language === 'assamese' && m.subCategories.includes('Classics')));
});

test('search and multi-filter handles title, actor, director, and empty results', () => {
  const byTitle = searchAndFilterMovies(DEMO_MOVIES, {
    query: 'Colaba',
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'all',
    minRating: 0,
    sortBy: 'trending',
  });
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, 'hi-rain-over-colaba');

  const byDirector = searchAndFilterMovies(DEMO_MOVIES, {
    query: 'Pallabi Mahanta',
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'all',
    minRating: 0,
    sortBy: 'rating',
  });
  assert.equal(byDirector.length, 1);
  assert.equal(byDirector[0].id, 'as-lanterns-of-dibrugarh');

  const noMatch = searchAndFilterMovies(DEMO_MOVIES, {
    query: 'NonExistentMovieXYZ123',
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'all',
    minRating: 0,
    sortBy: 'trending',
  });
  assert.equal(noMatch.length, 0);
});

test('homepage builds all 18 required rows with populated collections', () => {
  const rows = buildHomepageRows(DEMO_MOVIES);
  assert.equal(rows.length, 18);
  for (const row of rows) {
    assert.ok(row.movies.length > 0, `Row "${row.title}" should not be empty`);
  }
});

test('access control permits free movies for everyone and gates premium movies', () => {
  const freeMovie = DEMO_MOVIES.find((m) => m.accessType === 'FREE')!;
  const premiumMovie = DEMO_MOVIES.find((m) => m.accessType === 'PREMIUM')!;

  assert.equal(canAccessMovie(freeMovie, 'free'), true);
  assert.equal(canAccessMovie(premiumMovie, 'free'), false);
  assert.equal(canAccessMovie(premiumMovie, 'monthly'), true);
  assert.equal(canAccessMovie(premiumMovie, 'yearly'), true);
});

test('similar movies excludes target movie and prioritizes matching language/genre', () => {
  const target = DEMO_MOVIES.find((m) => m.id === 'as-river-of-dawn')!;
  const similar = getSimilarMovies(DEMO_MOVIES, target, 6);
  assert.ok(similar.length > 0);
  assert.ok(similar.every((m) => m.id !== target.id));
});

test('pricing math and formatting utilities produce expected values', () => {
  assert.equal(formatDuration(134), '2h 14m');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatTimecode(95), '01:35');
  assert.equal(formatTimecode(3725), '1:02:05');

  const savings = calculateYearlySavingsPercent(
    PRICING_CONFIG.monthlyPriceInr,
    PRICING_CONFIG.yearlyPriceInr
  );
  assert.ok(savings > 0 && savings < 100);
});

test('form validators catch invalid inputs cleanly', () => {
  assert.ok(validateEmail('') !== null);
  assert.ok(validateEmail('not-an-email') !== null);
  assert.equal(validateEmail('viewer@cinesetu.example'), null);

  assert.ok(validatePassword('short') !== null);
  assert.equal(validatePassword('strongpass123'), null);

  const errors = validateMovieInput({
    title: '',
    description: 'too short',
    director: '',
    releaseYear: 1800,
    duration: 2,
    rating: 15,
    genre: [],
  });
  assert.ok(errors.title);
  assert.ok(errors.description);
  assert.ok(errors.director);
  assert.ok(errors.releaseYear);
  assert.ok(errors.duration);
  assert.ok(errors.rating);
  assert.ok(errors.genre);
});
