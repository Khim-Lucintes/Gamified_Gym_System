/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Server Actions are stable in Next.js 15, no flag needed
  },
  images: {
    remotePatterns: [
      // Add Supabase storage bucket domain if using storage for avatars
      // { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
  // Suppress noisy hydration warnings from browser extensions
  reactStrictMode: true,
}

export default nextConfig
