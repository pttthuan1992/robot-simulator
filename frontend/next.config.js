/** @type {import('next').NextConfig} */
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  transpilePackages: ['antd'],
  env: {
    WEBSOCKET_URL: process.env.WEBSOCKET_URL || 'ws://localhost:8080',
    API_BASE_URL: process.env.API_BASE_URL || `${BACKEND_URL}/api`,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
}

module.exports = nextConfig