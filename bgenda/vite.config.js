import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// host + allowedHosts zodat de dev-server ook in Replit en StackBlitz bereikbaar is
export default defineConfig({
  plugins: [react()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true }
});
