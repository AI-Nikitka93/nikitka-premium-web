// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';

import tailwindcss from '@tailwindcss/vite';

const isVercelBuild = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_URL);

// https://astro.build/config
export default defineConfig({
  output: 'server',
  integrations: [
    react({
      experimentalDisableStreaming: true,
    }),
  ],
  adapter: isVercelBuild
    ? vercel({})
    : cloudflare({
        imageService: 'compile',
      }),

  vite: {
    plugins: [tailwindcss()]
  }
});
