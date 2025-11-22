import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        // Apply these security headers to all routes
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY', // Prevents clickjacking
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff', // Prevents MIME sniffing
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload', // Enforces HTTPS
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block', // Prevents XSS attacks
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin', // Controls information leakage
          },
        ],
      },
    ];
  },
};

export default nextConfig;