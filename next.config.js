/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // We use local SVG placeholders under `public/images/...`.
    dangerouslyAllowSVG: true,
  },
};

module.exports = nextConfig;

