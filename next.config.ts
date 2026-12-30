import type { NextConfig } from "next";
import path from "node:path";
const config: NextConfig = {
  devIndicators: false,
  turbopack: { root: path.resolve(".") },
};
export default config;
