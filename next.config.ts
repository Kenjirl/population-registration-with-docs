import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Template uploads: 2 MB file + room for the multipart overhead (default is 1 MB)
    serverActions: { bodySizeLimit: "2.1mb" },
  },
  // The cron reads these .docx files at runtime to restore deleted admin templates
  outputFileTracingIncludes: {
    "/api/keepalive": ["./supabase/seed/templates/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
