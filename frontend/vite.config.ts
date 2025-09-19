import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '10.110.1.11',
      'verify.bangmodhackathon.com',
      '.bangmodhackathon.com',
      'api.bangmodhackathon.phitik.com',
      '.bangmodhackathon.phitik.com'
    ]
  }
})
