/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/don-hang',
        destination: '/',
      },
      {
        source: '/tong-quan',
        destination: '/',
      },
      {
        source: '/bang-gia',
        destination: '/',
      },
      {
        source: '/bao-cao',
        destination: '/',
      },
    ];
  },
};

module.exports = nextConfig;
