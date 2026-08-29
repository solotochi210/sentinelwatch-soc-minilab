import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

// Repo-root Vercel project (Root Directory = "."): write .next at the repo root
// so the Next.js builder can find it. Local and soc-dashboard-as-root stay default.
if (process.env.SENTINELWATCH_VERCEL_ROOT === "1") {
  nextConfig.distDir = "../.next";
  nextConfig.outputFileTracingRoot = path.join(dir, "..");
}

export default nextConfig;
