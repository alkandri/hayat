import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:6901",
        changeOrigin: true,
      },
    },
    // Content Security Policy (dev server).
    // For production builds: set equivalent headers on your static file server.
    headers: {
      "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",          // Vite HMR requires unsafe-inline in dev
        "style-src 'self' 'unsafe-inline'",                // No external stylesheet CDNs — fonts are self-hosted
        "font-src 'self'",                                  // Fonts served from /assets/ (fontsource bundles)
        "connect-src 'self' http://127.0.0.1:6901 http://localhost:* https://translate.googleapis.com", // Google Translate API
        "img-src 'self' data:",                        // data: URIs used by chart library icons
        "frame-ancestors 'none'",                      // Block clickjacking / iframe embedding
        "base-uri 'self'",                             // Prevent <base> tag injection attacks
        "form-action 'self'",                          // Block forms posting to external URLs
      ].join("; "),
      "X-Content-Type-Options": "nosniff",             // Block MIME-type sniffing attacks
      "X-Frame-Options": "DENY",                       // Clickjacking protection (legacy browsers)
      "Referrer-Policy": "no-referrer",                // Don't leak URL in Referer when opening news links
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()", // Block unused browser APIs
    },
  },
})