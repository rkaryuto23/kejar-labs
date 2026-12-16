import type { NextConfig } from "next";

// Static export for GitLab Pages (design §9). SITE_BASE_PATH is the path Pages serves the site under,
// e.g. "/labs"; empty locally.
const basePath = process.env.SITE_BASE_PATH?.replace(/\/+$/, "") || undefined;

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // The repo root holds the workspace's only lockfile.
  turbopack: { root: new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1") },
};

export default config;
