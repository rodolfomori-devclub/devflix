import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { localChat } from './tests/localChat.js'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => ({
  plugins: [react(), command === 'serve' && {
    name: 'giovanna-demo',
    configureServer(server) {
      server.middlewares.use('/api/chat/stream', localChat)
    },
  }],
  base: '/',
  resolve: {
    alias: command === 'serve' && mode === 'demo'
      ? [{ find: /^firebase\/(firestore|storage)$/, replacement: fileURLToPath(new URL('./tests/demo.js', import.meta.url)) }]
      : [],
  },
}))
