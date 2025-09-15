/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // 禁用 React Strict Mode 解决 WebSocket 连接问题
  images: {
    domains: ['localhost'],
  },
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002',
  },
};

module.exports = nextConfig;