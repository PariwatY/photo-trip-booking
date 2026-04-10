import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**", // allow any HTTPS host (admin-uploaded model images)
      },
    ],
  },
};

export default nextConfig;
