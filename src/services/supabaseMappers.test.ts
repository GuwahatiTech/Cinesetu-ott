import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_MOVIES } from '../data/movies.ts';
import type { MovieRow, WatchHistoryRow } from '../types/database.ts';
import {
  buildSameOriginRedirectUrl,
  isApprovedHttpsMediaUrl,
  isPlaceholderAnonKey,
  isSafeMediaUrl,
  isSafeStreamUrl,
  isSafeSupabaseUrl,
  mapDomainMovieToEditorInsert,
  mapDomainMovieToEditorUpdate,
  mapDomainMovieToInsert,
  mapMovieRowToDomain,
  mapWatchHistoryRowToDomain,
  slugifyIdentifier,
} from './supabaseMappers.ts';

describe('supabaseMappers', () => {
  it('validates Supabase project URLs safely', () => {
    assert.equal(isSafeSupabaseUrl('https://sovfeeuopwpkeargvqjn.supabase.co'), true);
    assert.equal(isSafeSupabaseUrl('http://localhost:54321'), true);
    assert.equal(isSafeSupabaseUrl('http://127.0.0.1:54321'), true);
    assert.equal(isSafeSupabaseUrl('http://sovfeeuopwpkeargvqjn.supabase.co'), false);
    assert.equal(isSafeSupabaseUrl('javascript:alert(1)'), false);
    assert.equal(isSafeSupabaseUrl(''), false);
    assert.equal(isSafeSupabaseUrl(undefined), false);
  });

  it('detects placeholder and missing anon keys', () => {
    assert.equal(isPlaceholderAnonKey(undefined), true);
    assert.equal(isPlaceholderAnonKey(''), true);
    assert.equal(isPlaceholderAnonKey('YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY'), true);
    assert.equal(isPlaceholderAnonKey('placeholder-key'), true);
    assert.equal(isPlaceholderAnonKey('short'), true);
    assert.equal(isPlaceholderAnonKey('sb_publishable_1234567890abcdefghij'), false);
  });

  it('validates media and stream URLs strictly', () => {
    assert.equal(isApprovedHttpsMediaUrl('https://cdn.example.com/poster.jpg'), true);
    assert.equal(isApprovedHttpsMediaUrl('/src/assets/images/hero.jpg'), false);
    assert.equal(isApprovedHttpsMediaUrl('data:image/png;base64,abc'), false);
    assert.equal(isApprovedHttpsMediaUrl('http://insecure.example.com/poster.jpg'), false);
    assert.equal(isApprovedHttpsMediaUrl('//evil.example.com/poster.jpg'), false);

    assert.equal(isSafeMediaUrl('/src/assets/images/hero.jpg'), true);
    assert.equal(isSafeMediaUrl('https://cdn.example.com/poster.jpg'), true);
    assert.equal(isSafeMediaUrl('//evil.example.com/poster.jpg'), false);
    assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
    assert.equal(isSafeMediaUrl('data:image/svg+xml,<svg/>'), false);
    assert.equal(isSafeMediaUrl('http://insecure.example.com/poster.jpg'), false);

    assert.equal(isSafeStreamUrl('https://media.example.com/stream.m3u8'), true);
    assert.equal(isSafeStreamUrl('/local/file.mp4'), false);
    assert.equal(isSafeStreamUrl('http://media.example.com/stream.m3u8'), false);
    assert.equal(isSafeStreamUrl(null), false);
  });

  it('slugifies identifiers consistently', () => {
    assert.equal(slugifyIdentifier('AS River of Dawn!'), 'as-river-of-dawn');
    assert.equal(slugifyIdentifier('  hi-rain--over-colaba  '), 'hi-rain-over-colaba');
  });

  it('maps domain movie to DB insert while stripping unsafe artwork and stream URLs', () => {
    const sample = {
      ...DEMO_MOVIES[0],
      poster: 'javascript:alert(1)',
      backdrop: '/src/assets/images/hero.jpg',
      videoUrl: 'http://insecure.example.com/video.mp4',
      trailerUrl: 'data:text/html,<script>',
      isDemoContent: false,
      isPublished: false,
    };
    const insert = mapDomainMovieToInsert(sample, 'admin-uuid-1');
    assert.equal(insert.id, sample.id);
    assert.equal(insert.slug, sample.id);
    assert.equal(insert.is_demo_content, false);
    assert.equal(insert.is_published, false);
    assert.equal(insert.created_by, 'admin-uuid-1');
    assert.equal(insert.poster_url, '');
    assert.equal(insert.backdrop_url, '');
    assert.equal(insert.video_url, null);
    assert.equal(insert.trailer_url, null);
  });

  it('defaults undefined isPublished to false (draft-safe) in mapDomainMovieToInsert', () => {
    const unspecified = { ...DEMO_MOVIES[0] };
    delete (unspecified as Partial<typeof unspecified>).isPublished;
    assert.equal(mapDomainMovieToInsert(unspecified, 'admin-1').is_published, false);

    const explicitlyPublished = { ...DEMO_MOVIES[0], isPublished: true };
    assert.equal(mapDomainMovieToInsert(explicitlyPublished, 'admin-1').is_published, true);
  });

  it('builds editor-safe insert and update payloads without privileged fields', () => {
    const malicious = {
      ...DEMO_MOVIES[0],
      accessType: 'PREMIUM' as const,
      isPublished: true,
      isDemoContent: false,
      videoUrl: 'https://evil.example.com/stream.m3u8',
      trailerUrl: 'https://evil.example.com/trailer.m3u8',
      poster: 'data:image/svg+xml,<svg/>',
    };

    const editorInsert = mapDomainMovieToEditorInsert(malicious, 'editor-uuid-1');
    assert.equal(editorInsert.access_type, 'FREE');
    assert.equal(editorInsert.is_published, false);
    assert.equal(editorInsert.is_demo_content, true);
    assert.equal(editorInsert.video_url, null);
    assert.equal(editorInsert.trailer_url, null);
    assert.equal(editorInsert.poster_url, '');
    assert.equal(editorInsert.created_by, 'editor-uuid-1');

    const editorUpdate = mapDomainMovieToEditorUpdate(malicious) as Record<string, unknown>;
    assert.equal('access_type' in editorUpdate, false);
    assert.equal('is_published' in editorUpdate, false);
    assert.equal('is_demo_content' in editorUpdate, false);
    assert.equal('video_url' in editorUpdate, false);
    assert.equal('trailer_url' in editorUpdate, false);
    assert.equal('id' in editorUpdate, false);
    assert.equal('created_by' in editorUpdate, false);
  });

  it('maps DB movie row back to domain Movie preserving real flags and rejecting non-HTTPS URLs', () => {
    const row: MovieRow = {
      id: 'as-test-film',
      slug: 'as-test-film',
      title: 'Test River Film',
      description: 'A demo description.',
      language: 'assamese',
      language_label: 'Assamese',
      sub_categories: ['Feature Films'],
      release_year: 2025,
      duration_minutes: 118,
      rating: 8.4,
      age_rating: 'U/A 13+',
      poster_url: '/src/assets/images/test.jpg',
      backdrop_url: 'https://cdn.example.com/backdrop.jpg',
      artwork_theme: { motif: 'invalid-motif', accent: '#dc2626' },
      access_type: 'FREE',
      is_featured: true,
      is_trending: true,
      is_latest: false,
      is_popular_in_assam: true,
      is_classic: false,
      is_award_winning: false,
      is_demo_content: false,
      is_published: false,
      cast_members: ['Actor One'],
      director: 'Director One',
      subtitles: ['English'],
      audio_tracks: ['Assamese'],
      video_url: null,
      trailer_url: null,
      created_by: null,
      created_at: '2026-12-29T00:00:00Z',
      updated_at: '2026-12-29T00:00:00Z',
    };

    const domain = mapMovieRowToDomain(row, ['Drama', 'Mystery']);
    assert.equal(domain.id, 'as-test-film');
    assert.equal(domain.poster, '');
    assert.equal(domain.backdrop, 'https://cdn.example.com/backdrop.jpg');
    assert.equal(domain.duration, 118);
    assert.deepEqual(domain.genre, ['Drama', 'Mystery']);
    assert.equal(domain.artworkTheme.motif, 'horizon');
    assert.equal(domain.isDemoContent, false);
    assert.equal(domain.isPublished, false);
    assert.equal(domain.videoUrl, null);
    assert.equal(domain.trailerUrl, null);
  });

  it('maps watch_history row to WatchHistoryItem and builds safe redirect URLs', () => {
    const row: WatchHistoryRow = {
      id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000002',
      movie_id: 'as-river-of-dawn',
      progress_seconds: 420,
      duration_seconds: 7200,
      completed: false,
      last_watched_at: '2026-12-29T09:00:00Z',
      created_at: '2026-12-29T08:00:00Z',
      updated_at: '2026-12-29T09:00:00Z',
    };
    assert.deepEqual(mapWatchHistoryRowToDomain(row), {
      movieId: 'as-river-of-dawn',
      progressSeconds: 420,
      durationSeconds: 7200,
      lastWatchedAt: '2026-12-29T09:00:00Z',
    });

    assert.equal(
      buildSameOriginRedirectUrl('https://ais-dev.example.com/', 'login'),
      'https://ais-dev.example.com/#/login'
    );
  });
});
