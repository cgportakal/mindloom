import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  experimental: {
    agentUpgrade: false,
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  transpilePackages: [
    '@mindloom/shared',
    '@mindloom/db',
    '@mindloom/ai',
    '@mindloom/ui-tokens',
  ],
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'mammoth', 'xlsx', '@napi-rs/canvas'],
  outputFileTracingIncludes: {
    '/api/media/worker': [
      '../../node_modules/.pnpm/@napi-rs+canvas@*/node_modules/@napi-rs/canvas/**/*',
      '../../node_modules/.pnpm/@napi-rs+canvas-*/node_modules/@napi-rs/canvas-*/**/*',
      '../../node_modules/.pnpm/pdfjs-dist@*/node_modules/pdfjs-dist/legacy/build/*.mjs',
    ],
  },
};

export default nextConfig;
