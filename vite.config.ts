import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    watch: {
      // Use polling so dev can start even when the OS cannot allocate a file watcher.
      usePolling: true,
      interval: 300,
    },
  },
});
