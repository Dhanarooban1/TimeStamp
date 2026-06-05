import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'

function copyServiceScripts() {
  return {
    name: 'copy-service-scripts',
    apply: 'build',
    generateBundle() {
      for (const filePath of ['src/services/background.js', 'src/services/content.js', 'icons/icon16.png', 'icons/icon48.png', 'icons/icon128.png']) {
        const absolutePath = path.resolve(process.cwd(), filePath)
        const source = fs.readFileSync(absolutePath)

        this.emitFile({
          type: 'asset',
          fileName: filePath,
          source,
        })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), copyServiceScripts()],
})
