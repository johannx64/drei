import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BufferGeometry, Mesh, WebGLRenderer } from 'three'
import { ScreenQuad } from '../../src/core/Geometry/ScreenQuad/ScreenQuad'

extend({ Mesh })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 80, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('the internally created fullscreen triangle is disposed on unmount', async () => {
  const ref = React.createRef<Mesh>()
  flushSync(() => root.render(<ScreenQuad ref={ref} />))
  const geometry = ref.current!.geometry
  const dispose = vi.fn()
  geometry.addEventListener('dispose', dispose)
  flushSync(() => root.render(null))
  await expect.poll(() => dispose.mock.calls.length).toBe(1)
})

test('an externally supplied geometry remains owned by its caller', async () => {
  const geometry = new BufferGeometry()
  const dispose = vi.fn()
  geometry.addEventListener('dispose', dispose)
  try {
    flushSync(() => root.render(<ScreenQuad geometry={geometry} />))
    flushSync(() => root.render(null))
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(dispose).not.toHaveBeenCalled()
  } finally {
    geometry.dispose()
  }
})
