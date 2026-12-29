import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  deriveAccessLevel,
  evaluateAdminRouteAccess,
  getAdminCapabilities,
  isApprovedHttpsArtworkUrl,
  isApprovedHttpsStreamUrl,
  isSessionExpired,
  sanitizeNextPath,
} from './authz';

describe('authz policy & route guard logic', () => {
  const futureExp = Math.floor((Date.now() + 3600_000) / 1000);
  const pastExp = Math.floor((Date.now() - 60_000) / 1000);

  it('locks /admin when Supabase is not configured (demo-local mode)', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: false,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['admin'],
    });
    assert.equal(res.status, 'unauthenticated');
    assert.equal(res.level, 'none');
    assert.equal(res.redirectReason, 'supabase_required');
  });

  it('returns loading while auth verification is in flight', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: true,
      session: null,
      roles: [],
    });
    assert.equal(res.status, 'loading');
  });

  it('redirects unauthenticated callers to login', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: null,
      roles: ['admin'],
    });
    assert.equal(res.status, 'unauthenticated');
    assert.equal(res.redirectReason, 'auth_required');
  });

  it('detects expired sessions accurately and blocks /admin', () => {
    assert.equal(isSessionExpired(null), true);
    assert.equal(isSessionExpired({ expires_at: pastExp }), true);
    assert.equal(isSessionExpired({ expires_at: futureExp }), false);

    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: pastExp },
      roles: ['admin'],
    });
    assert.equal(res.status, 'unauthenticated');
    assert.equal(res.redirectReason, 'session_expired');
  });

  it('denies normal authenticated user access to /admin', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['user'],
    });
    assert.equal(res.status, 'forbidden');
    assert.equal(res.level, 'none');
  });

  it('grants editor draft/metadata-only capabilities', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['user', 'editor'],
    });
    assert.equal(res.status, 'allowed');
    assert.equal(res.level, 'editor');

    const caps = getAdminCapabilities(res.level);
    assert.equal(caps.canCreateDraftMovie, true);
    assert.equal(caps.canEditOrdinaryMetadata, true);
    assert.equal(caps.canPublish, false);
    assert.equal(caps.canChangeAccessType, false);
    assert.equal(caps.canEditMediaUrls, false);
    assert.equal(caps.canChangeDemoFlag, false);
    assert.equal(caps.canDeleteMovie, false);
    assert.equal(caps.canManageRoles, false);
  });

  it('grants admin full management capabilities', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['user', 'editor', 'admin'],
    });
    assert.equal(res.status, 'allowed');
    assert.equal(res.level, 'admin');
    assert.equal(deriveAccessLevel(['admin']), 'admin');

    const caps = getAdminCapabilities(res.level);
    assert.equal(caps.canPublish, true);
    assert.equal(caps.canChangeAccessType, true);
    assert.equal(caps.canEditMediaUrls, true);
    assert.equal(caps.canChangeDemoFlag, true);
    assert.equal(caps.canDeleteMovie, true);
    assert.equal(caps.canManageRoles, true);
  });

  it('enforces approved HTTPS artwork and stream URLs', () => {
    assert.equal(isApprovedHttpsArtworkUrl(''), true);
    assert.equal(isApprovedHttpsArtworkUrl('https://cdn.example.com/poster.jpg'), true);
    assert.equal(isApprovedHttpsArtworkUrl('http://cdn.example.com/poster.jpg'), false);
    assert.equal(isApprovedHttpsArtworkUrl('/src/assets/images/hero.jpg'), false);
    assert.equal(isApprovedHttpsArtworkUrl('data:image/png;base64,abc'), false);
    assert.equal(isApprovedHttpsArtworkUrl('javascript:alert(1)'), false);
    assert.equal(isApprovedHttpsArtworkUrl('//evil.example.com/a.jpg'), false);

    assert.equal(isApprovedHttpsStreamUrl(''), true);
    assert.equal(isApprovedHttpsStreamUrl('https://stream.example.com/video.m3u8'), true);
    assert.equal(isApprovedHttpsStreamUrl('http://stream.example.com/video.m3u8'), false);
    assert.equal(isApprovedHttpsStreamUrl('data:text/html,<script>'), false);
  });

  it('fails closed with error when role verification fails even if stale roles are present', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['admin'],
      roleError: 'Database unavailable',
      roleVerified: false,
    });
    assert.equal(res.status, 'error');
    assert.equal(res.level, 'none');
    assert.equal(res.message, 'Database unavailable');
  });

  it('stays in loading state when session exists but roles are not yet verified', () => {
    const res = evaluateAdminRouteAccess({
      isSupabaseConfigured: true,
      authLoading: false,
      session: { expires_at: futureExp },
      roles: ['admin'],
      roleVerified: false,
    });
    assert.equal(res.status, 'loading');
    assert.equal(res.level, 'none');
  });

  it('sanitizes next redirect paths against open redirects', () => {
    assert.equal(sanitizeNextPath('/admin'), '/admin');
    assert.equal(sanitizeNextPath('/my-list'), '/my-list');
    assert.equal(sanitizeNextPath('https://evil.example.com'), '/profile');
    assert.equal(sanitizeNextPath('//evil.example.com'), '/profile');
    assert.equal(sanitizeNextPath('/\\evil'), '/profile');
    assert.equal(sanitizeNextPath('/unknown/secret'), '/profile');
  });
});
