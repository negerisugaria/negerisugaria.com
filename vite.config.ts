import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getSupabaseOrigins(): string[] {
  const raw = process.env.VITE_SUPABASE_URL?.trim();
  if (!raw) return ['https://*.supabase.co', 'wss://*.supabase.co'];
  try {
    const parsed = new URL(raw);
    const origins = [parsed.origin, `wss://${parsed.host}`, 'https://*.supabase.co', 'wss://*.supabase.co'];
    return Array.from(new Set(origins));
  } catch {
    return ['https://*.supabase.co', 'wss://*.supabase.co'];
  }
}

const connectOrigins = ["'self'", ...getSupabaseOrigins()].join(' ');

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: data: blob:",
  "media-src 'self' https: blob:",
  `connect-src ${connectOrigins}`,
  'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');

function securityMetaPlugin(): Plugin {
  return {
    name: 'inject-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta name="viewport"',
        `<meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />\n    <meta name="viewport"`
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), securityMetaPlugin()],
  build: {
    sourcemap: false,
  },
  server: {
    port: 8081,
  },
  preview: {
    port: 8080,
  },
});
