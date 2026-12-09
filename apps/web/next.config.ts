import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  transpilePackages: [
    '@mindloom/shared',
    '@mindloom/db',
    '@mindloom/ai',
    '@mindloom/ui-tokens',
  ],
};

export default nextConfig;
