import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Free inactive compiled pages from memory after 30s, keep max 2 pages buffered in dev
  onDemandEntries: {
    maxInactiveAge: 30 * 1000,
    pagesBufferLength: 2,
  },
  experimental: {
    turbopackMemoryLimit: 512 * 1024 * 1024,
  },
  turbopack: {
    root: __dirname,
  },
  // Allow any device on the local network to access the dev server
  allowedDevOrigins: [
    "http://192.168.100.7",
    "http://192.168.0.*",
    "http://192.168.1.*",
    "http://192.168.100.*",
  ],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ibb.co' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com' },
      { protocol: 'https', hostname: 'storage.googleapis.com' },
      { protocol: 'https', hostname: '**.firebasestorage.app' },
      { protocol: 'https', hostname: 'firebasestorage.app' },
      { protocol: 'https', hostname: '**.googleusercontent.com' },
      { protocol: 'https', hostname: 'i.scdn.co' },
    ],
  },
};

export default nextConfig;