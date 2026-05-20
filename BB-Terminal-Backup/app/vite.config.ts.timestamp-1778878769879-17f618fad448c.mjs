// vite.config.ts
import { defineConfig } from "file:///sessions/jolly-charming-feynman/mnt/MyTerminal/BB-Terminal/app/node_modules/vite/dist/node/index.js";
import react from "file:///sessions/jolly-charming-feynman/mnt/MyTerminal/BB-Terminal/app/node_modules/@vitejs/plugin-react/dist/index.js";
import path from "node:path";
var __vite_injected_original_dirname = "/sessions/jolly-charming-feynman/mnt/MyTerminal/BB-Terminal/app";
var vite_config_default = defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__vite_injected_original_dirname, "src") }
  },
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:6901",
        changeOrigin: true
      }
    },
    // Content Security Policy (dev server).
    // For production builds: set equivalent headers on your static file server.
    headers: {
      "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        // Vite HMR requires unsafe-inline in dev
        "style-src 'self' 'unsafe-inline'",
        // No external stylesheet CDNs — fonts are self-hosted
        "font-src 'self'",
        // Fonts served from /assets/ (fontsource bundles)
        "connect-src 'self'",
        // All API calls route through /api proxy → localhost
        "img-src 'self' data:",
        // data: URIs used by chart library icons
        "frame-ancestors 'none'",
        // Block clickjacking / iframe embedding
        "base-uri 'self'",
        // Prevent <base> tag injection attacks
        "form-action 'self'"
        // Block forms posting to external URLs
      ].join("; "),
      "X-Content-Type-Options": "nosniff",
      // Block MIME-type sniffing attacks
      "X-Frame-Options": "DENY",
      // Clickjacking protection (legacy browsers)
      "Referrer-Policy": "no-referrer",
      // Don't leak URL in Referer when opening news links
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
      // Block unused browser APIs
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvc2Vzc2lvbnMvam9sbHktY2hhcm1pbmctZmV5bm1hbi9tbnQvTXlUZXJtaW5hbC9CQi1UZXJtaW5hbC9hcHBcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9zZXNzaW9ucy9qb2xseS1jaGFybWluZy1mZXlubWFuL21udC9NeVRlcm1pbmFsL0JCLVRlcm1pbmFsL2FwcC92aXRlLmNvbmZpZy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vc2Vzc2lvbnMvam9sbHktY2hhcm1pbmctZmV5bm1hbi9tbnQvTXlUZXJtaW5hbC9CQi1UZXJtaW5hbC9hcHAvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHJlYWN0IGZyb20gXCJAdml0ZWpzL3BsdWdpbi1yZWFjdFwiO1xuaW1wb3J0IHBhdGggZnJvbSBcIm5vZGU6cGF0aFwiO1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xuICBwbHVnaW5zOiBbcmVhY3QoKV0sXG4gIHJlc29sdmU6IHtcbiAgICBhbGlhczogeyBcIkBcIjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgXCJzcmNcIikgfSxcbiAgfSxcbiAgc2VydmVyOiB7XG4gICAgcG9ydDogNTE3MyxcbiAgICBzdHJpY3RQb3J0OiBmYWxzZSxcbiAgICBwcm94eToge1xuICAgICAgXCIvYXBpXCI6IHtcbiAgICAgICAgdGFyZ2V0OiBcImh0dHA6Ly8xMjcuMC4wLjE6NjkwMVwiLFxuICAgICAgICBjaGFuZ2VPcmlnaW46IHRydWUsXG4gICAgICB9LFxuICAgIH0sXG4gICAgLy8gQ29udGVudCBTZWN1cml0eSBQb2xpY3kgKGRldiBzZXJ2ZXIpLlxuICAgIC8vIEZvciBwcm9kdWN0aW9uIGJ1aWxkczogc2V0IGVxdWl2YWxlbnQgaGVhZGVycyBvbiB5b3VyIHN0YXRpYyBmaWxlIHNlcnZlci5cbiAgICBoZWFkZXJzOiB7XG4gICAgICBcIkNvbnRlbnQtU2VjdXJpdHktUG9saWN5XCI6IFtcbiAgICAgICAgXCJkZWZhdWx0LXNyYyAnc2VsZidcIixcbiAgICAgICAgXCJzY3JpcHQtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZSdcIiwgICAgICAgICAgLy8gVml0ZSBITVIgcmVxdWlyZXMgdW5zYWZlLWlubGluZSBpbiBkZXZcbiAgICAgICAgXCJzdHlsZS1zcmMgJ3NlbGYnICd1bnNhZmUtaW5saW5lJ1wiLCAgICAgICAgICAgICAgICAvLyBObyBleHRlcm5hbCBzdHlsZXNoZWV0IENETnMgXHUyMDE0IGZvbnRzIGFyZSBzZWxmLWhvc3RlZFxuICAgICAgICBcImZvbnQtc3JjICdzZWxmJ1wiLCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAvLyBGb250cyBzZXJ2ZWQgZnJvbSAvYXNzZXRzLyAoZm9udHNvdXJjZSBidW5kbGVzKVxuICAgICAgICBcImNvbm5lY3Qtc3JjICdzZWxmJ1wiLCAgICAgICAgICAgICAgICAgICAgICAgICAgLy8gQWxsIEFQSSBjYWxscyByb3V0ZSB0aHJvdWdoIC9hcGkgcHJveHkgXHUyMTkyIGxvY2FsaG9zdFxuICAgICAgICBcImltZy1zcmMgJ3NlbGYnIGRhdGE6XCIsICAgICAgICAgICAgICAgICAgICAgICAgLy8gZGF0YTogVVJJcyB1c2VkIGJ5IGNoYXJ0IGxpYnJhcnkgaWNvbnNcbiAgICAgICAgXCJmcmFtZS1hbmNlc3RvcnMgJ25vbmUnXCIsICAgICAgICAgICAgICAgICAgICAgIC8vIEJsb2NrIGNsaWNramFja2luZyAvIGlmcmFtZSBlbWJlZGRpbmdcbiAgICAgICAgXCJiYXNlLXVyaSAnc2VsZidcIiwgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIFByZXZlbnQgPGJhc2U+IHRhZyBpbmplY3Rpb24gYXR0YWNrc1xuICAgICAgICBcImZvcm0tYWN0aW9uICdzZWxmJ1wiLCAgICAgICAgICAgICAgICAgICAgICAgICAgLy8gQmxvY2sgZm9ybXMgcG9zdGluZyB0byBleHRlcm5hbCBVUkxzXG4gICAgICBdLmpvaW4oXCI7IFwiKSxcbiAgICAgIFwiWC1Db250ZW50LVR5cGUtT3B0aW9uc1wiOiBcIm5vc25pZmZcIiwgICAgICAgICAgICAgLy8gQmxvY2sgTUlNRS10eXBlIHNuaWZmaW5nIGF0dGFja3NcbiAgICAgIFwiWC1GcmFtZS1PcHRpb25zXCI6IFwiREVOWVwiLCAgICAgICAgICAgICAgICAgICAgICAgLy8gQ2xpY2tqYWNraW5nIHByb3RlY3Rpb24gKGxlZ2FjeSBicm93c2VycylcbiAgICAgIFwiUmVmZXJyZXItUG9saWN5XCI6IFwibm8tcmVmZXJyZXJcIiwgICAgICAgICAgICAgICAgLy8gRG9uJ3QgbGVhayBVUkwgaW4gUmVmZXJlciB3aGVuIG9wZW5pbmcgbmV3cyBsaW5rc1xuICAgICAgXCJQZXJtaXNzaW9ucy1Qb2xpY3lcIjogXCJjYW1lcmE9KCksIG1pY3JvcGhvbmU9KCksIGdlb2xvY2F0aW9uPSgpXCIsIC8vIEJsb2NrIHVudXNlZCBicm93c2VyIEFQSXNcbiAgICB9LFxuICB9LFxufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQStXLFNBQVMsb0JBQW9CO0FBQzVZLE9BQU8sV0FBVztBQUNsQixPQUFPLFVBQVU7QUFGakIsSUFBTSxtQ0FBbUM7QUFJekMsSUFBTyxzQkFBUSxhQUFhO0FBQUEsRUFDMUIsU0FBUyxDQUFDLE1BQU0sQ0FBQztBQUFBLEVBQ2pCLFNBQVM7QUFBQSxJQUNQLE9BQU8sRUFBRSxLQUFLLEtBQUssUUFBUSxrQ0FBVyxLQUFLLEVBQUU7QUFBQSxFQUMvQztBQUFBLEVBQ0EsUUFBUTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osT0FBTztBQUFBLE1BQ0wsUUFBUTtBQUFBLFFBQ04sUUFBUTtBQUFBLFFBQ1IsY0FBYztBQUFBLE1BQ2hCO0FBQUEsSUFDRjtBQUFBO0FBQUE7QUFBQSxJQUdBLFNBQVM7QUFBQSxNQUNQLDJCQUEyQjtBQUFBLFFBQ3pCO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsUUFDQTtBQUFBO0FBQUEsTUFDRixFQUFFLEtBQUssSUFBSTtBQUFBLE1BQ1gsMEJBQTBCO0FBQUE7QUFBQSxNQUMxQixtQkFBbUI7QUFBQTtBQUFBLE1BQ25CLG1CQUFtQjtBQUFBO0FBQUEsTUFDbkIsc0JBQXNCO0FBQUE7QUFBQSxJQUN4QjtBQUFBLEVBQ0Y7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
