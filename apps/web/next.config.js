const path = require("path");

const payloadMediaPatterns = Array.from(new Set([
  process.env.PAYLOAD_URL?.trim(),
  process.env.PAYLOAD_PUBLIC_URL?.trim(),
])).flatMap((origin) => {
  if (!origin) return [];
  const { protocol, hostname, port } = new URL(origin);
  if (protocol !== "http:" && protocol !== "https:") {
    throw new Error("Payload media origin must use HTTP or HTTPS.");
  }
  return [{ protocol: protocol.slice(0, -1), hostname, port, pathname: "/api/media/file/**" }];
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.WEB_STANDALONE === "1" ? "standalone" : undefined,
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
      ...payloadMediaPatterns,
    ],
  },
};

module.exports = nextConfig;
