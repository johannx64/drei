import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const fromRoot = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

// Material tests exercise the WebGPU entry's aliases without initializing a GPU.
export default defineConfig({
  test: {
    include: ['src/utils/withUniforms.test.ts'],
    environment: 'node',
    globals: true,
  },
  resolve: {
    alias: {
      '#three': 'three/webgpu',
      '#three-addons': fromRoot('./src/utils/three-addons-webgpu.ts'),
      '#drei-platform': fromRoot('./src/utils/drei-platform-webgpu.ts'),
      '@core': fromRoot('./src/core'),
      '@legacy': fromRoot('./src/legacy'),
      '@webgpu': fromRoot('./src/webgpu'),
      '@external': fromRoot('./src/external'),
      '@experimental': fromRoot('./src/experimental'),
      '@utils': fromRoot('./src/utils'),
      '@lib': fromRoot('./lib'),
    },
  },
})
