/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@repo/components',
    '@repo/design-system',
    '@repo/ui',
  ],
  images: {
    domains: ['localhost'],
  },
};

module.exports = nextConfig;