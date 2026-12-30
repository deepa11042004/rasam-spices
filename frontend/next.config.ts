import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server otherwise prints server action calls in the terminal; keep admin input,
  // including passwords, out of it.
  logging: { serverFunctions: false },
  images: {
    // Next 16 only serves qualities on this list (default [75]). 90 is used for pack photos, the hero
    // collection and the dish photos, which are re-encoded from already-compressed sources.
    // 82 is used for the homepage product card thumbnails.
    qualities: [75, 82, 90],
    // Keep resized images for seven days (the default is four hours). There is no way to purge
    // them, so a replaced image needs a new file name.
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      {
        // Admin-uploaded dish images live in Vercel Blob; next/image must be
        // allowed to optimise them. Each store gets its own subdomain.
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  serverExternalPackages: [
    "@prisma/adapter-mariadb",
    "@prisma/client",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
