import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Add more trusted hostnames here as needed (e.g. your CDN).
      // Avoid "**" wildcards — they allow SSRF via Next.js image optimisation.
    ],
  },
};

export default nextConfig;
