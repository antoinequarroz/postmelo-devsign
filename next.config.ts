import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image, like the other apps of the suite.
  output: "standalone",
};

export default nextConfig;
