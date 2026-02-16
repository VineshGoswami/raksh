/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable Turbopack to use standard webpack (better API route support)
  turbo: undefined,

  // Enable standalone output for Docker
  output: 'standalone',

  // Ensure API routes are properly handled
  async rewrites() {
    return [];
  },
};

export default nextConfig;
