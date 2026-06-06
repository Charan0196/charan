import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Allow serving uploaded files
  images: {
    unoptimized: true,
  },
  // Increase body size limit for file uploads
  experimental: {
    serverActions: {
      bodySizeLimit: '25mb',
    },
  },
};

export default nextConfig;
