/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.KAVACH_API_URL 
          ? `${process.env.KAVACH_API_URL}/api/:path*` 
          : 'http://api:8000/api/:path*'
      }
    ];
  }
};

module.exports = nextConfig;
