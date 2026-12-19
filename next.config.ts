import type { NextConfig } from "next";
import { buildStaticSecurityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
  },
  async headers() {
    const isProduction = process.env.NODE_ENV === "production";
    const allowDevPreviewFraming =
      process.env.NODE_ENV === "development" &&
      Boolean(process.env.CSP_HEADER_VALUE?.trim());

    return [
      {
        source: "/(.*)",
        headers: buildStaticSecurityHeaders({
          isProduction,
          allowDevPreviewFraming,
        }),
      },
    ];
  },
};

export default nextConfig;
