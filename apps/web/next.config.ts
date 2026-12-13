import path from 'node:path';
import type { NextConfig } from 'next';

// The server image (deploy/) sets NEXT_OUTPUT=standalone: a self-contained server with only the
// files it needs. Local `next dev` / `next start` keep the normal output.
const standalone = process.env.NEXT_OUTPUT === 'standalone';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  ...(standalone
    ? {
        output: 'standalone',
        // Monorepo: trace files from the repo root so @boldstone/shared is included.
        outputFileTracingRoot: path.join(process.cwd(), '..', '..'),
      }
    : {}),
};

export default nextConfig;
