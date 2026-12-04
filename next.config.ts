import type { NextConfig } from 'next';
import { securityHeaders } from './lib/security-headers';

const nextConfig: NextConfig = {
  headers: async () => [{ source: '/(.*)', headers: securityHeaders() }],
  /* Image optimization settings for Vercel next/image */
  images: {
    unoptimized: process.env.NODE_ENV === 'development',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'www.gbstem.org',
        port: '',
        pathname: '/**',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'gbstem.org',
        port: '',
        pathname: '/**',
        search: '',
      },
    ],
  },
  staticPageGenerationTimeout: 120,
};

export default nextConfig;
