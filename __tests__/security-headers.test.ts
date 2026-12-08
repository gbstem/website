/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import nextConfig from '@/next.config';
import { GIVING_CAMPAIGN_CARD_URL } from '@/lib/constants';
import { contentSecurityPolicy, PERMISSIONS_POLICY, securityHeaders } from '@/lib/security-headers';

const directives = (policy: string) =>
  new Map(
    policy.split('; ').map((d) => {
      const [name, ...values] = d.split(' ');
      return [name, values.join(' ')];
    })
  );

describe('contentSecurityPolicy', () => {
  const prod = directives(contentSecurityPolicy(false));

  it('denies everything not listed', () => {
    for (const name of ['default-src', 'base-uri', 'form-action', 'frame-ancestors']) {
      expect(prod.get(name)).toBe("'none'");
    }
  });

  it('runs no third-party scripts, and eval only in development', () => {
    expect(prod.get('script-src')).toBe("'self' 'unsafe-inline'");
    expect(directives(contentSecurityPolicy(true)).get('script-src')).toBe(
      "'self' 'unsafe-inline' 'unsafe-eval'"
    );
  });

  it('keeps styles, images, fonts and connections same-origin', () => {
    expect(prod.get('style-src')).toBe("'self' 'unsafe-inline'");
    expect(prod.get('img-src')).toBe("'self' data:");
    expect(prod.get('font-src')).toBe("'self'");
    expect(prod.get('connect-src')).toBe("'self'");
  });

  it('allows only the PayPal campaign card to be framed', () => {
    expect(prod.get('frame-src')).toBe(new URL(GIVING_CAMPAIGN_CARD_URL).origin);
  });
});

describe('PERMISSIONS_POLICY', () => {
  const entries = PERMISSIONS_POLICY.split(', ');

  it('denies every listed feature', () => {
    for (const entry of entries) expect(entry).toMatch(/^[a-z0-9-]+=\(\)$/);
    expect(entries).toContain('camera=()');
  });

  it('leaves unload alone, because Cypress hangs without it', () => {
    expect(PERMISSIONS_POLICY).not.toContain('unload=');
  });
});

describe('next.config headers', () => {
  it('sends the security headers on every path', async () => {
    expect(await nextConfig.headers!()).toEqual([{ source: '/(.*)', headers: securityHeaders() }]);
    expect(securityHeaders().map((h) => h.key)).toEqual([
      'Content-Security-Policy',
      'Permissions-Policy',
      'Referrer-Policy',
      'X-Content-Type-Options',
    ]);
  });
});
