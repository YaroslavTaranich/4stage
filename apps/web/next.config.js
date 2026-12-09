const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@4stage/ui", "@4stage/widgets"],
  outputFileTracingRoot: path.join(__dirname, "../.."),
  images: {
    // Local placeholders + remote images from MinIO/Payload.
    dangerouslyAllowSVG: true,
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "9000" },
      { protocol: "https", hostname: "localhost", port: "9000" },
      { protocol: "http", hostname: "127.0.0.1", port: "9000" },
      { protocol: "https", hostname: "127.0.0.1", port: "9000" },
      { protocol: "http", hostname: "localhost", port: "3001" },
      { protocol: "https", hostname: "localhost", port: "3001" },
    ],
  },
};

module.exports = nextConfig;
