import type { NextConfig } from "next";

const serverActionAllowedOrigins = [
  "localhost:3000",
  "127.0.0.1:3000",
  "*.app.github.dev",
];

if (process.env.CODESPACE_NAME) {
  serverActionAllowedOrigins.push(
    `${process.env.CODESPACE_NAME}-3000.app.github.dev`
  );
}

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: serverActionAllowedOrigins,
    },
  },
};

export default nextConfig;
