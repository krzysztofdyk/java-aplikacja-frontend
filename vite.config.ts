import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The backend accepts requests only from this address (CORS), so the port may not change by itself.
const server = { host: 'localhost', port: 5173, strictPort: true };

export default defineConfig({
  plugins: [react()],
  server,
  preview: server,
});
