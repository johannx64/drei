import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CubeTexture, WebGLRenderer } from 'three'
import { useCubeTexture } from '../../src/core/Textures/CubeTexture/CubeTexture'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('the path is part of cube texture loading and cache identity', async () => {
  const files = Array(6).fill('')
  const makePath = (color: string) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="' +
        color +
        '"/></svg>'
    )
  let texture: CubeTexture | undefined
  function Capture({ path }: { path: string }) {
    texture = useCubeTexture(files, { path })
    return null
  }
  const render = (path: string) =>
    root.render(
      <React.Suspense fallback={null}>
        <Capture path={path} />
      </React.Suspense>
    )
  const first = makePath('red')
  const second = makePath('blue')
  render(first)
  await expect.poll(() => texture?.images[0]?.src).toBe(first)
  const original = texture
  render(second)
  await expect.poll(() => texture?.images[0]?.src).toBe(second)
  expect(texture).not.toBe(original)
  const sample = document.createElement('canvas')
  sample.width = sample.height = 4
  const ctx = sample.getContext('2d')!
  ctx.drawImage(texture!.images[0], 0, 0)
  expect(Array.from(ctx.getImageData(2, 2, 1, 1).data)).toEqual([0, 0, 255, 255])
})
