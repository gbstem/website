/**
 * Security response headers, sent by next.config.ts. They are the same for every request so that
 * pages stay static and CDN-cached. That rules out a per-request script nonce.
 */

/**
 * Everything is same-origin except the one PayPal iframe. The Google fonts are downloaded by
 * next/font at build time and served from /_next/static/media.
 * - default-src 'none' denies anything not listed below (media, objects, workers…).
 * - script-src needs 'unsafe-inline': Next.js writes inline scripts into each static page, and
 *   they change whenever a page is regenerated. Scripts from other origins are still blocked.
 *   In development React also needs 'unsafe-eval'.
 * - style-src needs 'unsafe-inline' for the style={…} attributes in prerendered pages.
 * - img-src allows data: for the images inlined in our CSS.
 * - frame-src is for the PayPal campaign card (components/GivingSeasonPromo.tsx).
 * - Adding a third-party script, font, image, frame or API means listing it here, or the browser
 *   blocks it and logs why in its console.
 */
export function contentSecurityPolicy(isDev = process.env.NODE_ENV === 'development'): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    'frame-src https://www.paypal.com',
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * Browser features denied to the page and to any frame, including PayPal's (`=()`). To use one,
 * change it to `=(self)`. The list is every feature Chrome 158 knows about
 * (document.featurePolicy.features()), leaving out client hints (ch-*), aria-notify and
 * focus-without-user-activation, which are harmless or help accessibility and autofocus.
 * Firefox and Safari ignore most of this header.
 */
export const PERMISSIONS_POLICY = [
  // Sensors, capture and location
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'display-capture=()',
  'captured-surface-control=()',
  'speaker-selection=()',
  'accelerometer=()',
  'gyroscope=()',
  'magnetometer=()',
  'compute-pressure=()',
  'idle-detection=()',
  // Local network probing (local-network-access is the name Chrome used before the split)
  'local-network=()',
  'loopback-network=()',
  'local-network-access=()',
  // Hardware
  'usb=()',
  'serial=()',
  'hid=()',
  'midi=()',
  'gamepad=()',
  'xr-spatial-tracking=()',
  'screen-wake-lock=()',
  'window-management=()',
  'local-fonts=()',
  'keyboard-map=()',
  // Credentials and payments
  'payment=()',
  'otp-credentials=()',
  'identity-credentials-get=()',
  'digital-credentials-get=()',
  'digital-credentials-create=()',
  'publickey-credentials-get=()',
  'publickey-credentials-create=()',
  'storage-access=()',
  // Media and playback
  'fullscreen=()',
  'autoplay=()',
  'picture-in-picture=()',
  'encrypted-media=()',
  'media-playback-while-not-visible=()',
  'on-device-speech-recognition=()',
  // Clipboard API (keyboard copy and paste still work)
  'clipboard-read=()',
  'clipboard-write=()',
  // Built-in AI
  'language-model=()',
  'language-detector=()',
  'summarizer=()',
  'translator=()',
  // Ads and tracking
  'browsing-topics=()',
  'interest-cohort=()',
  'private-state-token-issuance=()',
  'private-state-token-redemption=()',
  // Legacy or background behaviour nothing here relies on. Don't add unload=(): Cypress relies on
  // the unload event and hangs without it.
  'sync-xhr=()',
  'deferred-fetch=()',
  'deferred-fetch-minimal=()',
  'web-app-installation=()',
  'cross-origin-isolated=()',
].join(', ');

export const securityHeaders = (isDev?: boolean) => [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy(isDev) },
  { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
];
