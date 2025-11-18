/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@repo/components',
    '@repo/design-system',
    '@repo/ui',
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: '**.github.com',
      },
    ],
  },
};

module.exports = nextConfig;
