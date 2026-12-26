import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { API_KEY_DAYS } from './amplify/settings';

// The API key's expiry date for this build (the backend is deployed in the same Amplify build).
const apiKeyExpires = new Date(Date.now() + API_KEY_DAYS * 864e5).toISOString().slice(0, 10);

// Amplify Hosting sets AWS_APP_ID and AWS_BRANCH during the build, which gives the public URL
// needed for the Viber link preview (og:image must be an absolute URL).
const siteUrl =
  process.env.SITE_URL ??
  (process.env.AWS_APP_ID && process.env.AWS_BRANCH
    ? `https://${process.env.AWS_BRANCH}.${process.env.AWS_APP_ID}.amplifyapp.com`
    : '');

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
    },
  ],
  define: { __API_KEY_EXPIRES__: JSON.stringify(apiKeyExpires) },
  // DEMO=true (set on the demo branch in Amplify) shows the demo banner; it is not a secret.
  envPrefix: ['VITE_', 'DEMO'],
  resolve: {
    // Only used by demo mode, which runs the real resolvers in the browser.
    alias: {
      '@aws-appsync/utils': fileURLToPath(new URL('./devsim/appsync-utils.js', import.meta.url)),
    },
  },
});
