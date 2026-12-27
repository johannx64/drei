import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PerspectiveCamera, WebGLRenderer } from 'three'
import { CameraShake } from '../../src/core/Effects/CameraShake/CameraShake'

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

test('zero-intensity shake keeps a replacement camera orientation without controls', async () => {
  let state: RootState
  let observedCamera: RootState['camera']
  function Capture() {
    state = useThree()
    observedCamera = useThree((state) => state.camera)
    return null
  }
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <CameraShake intensity={0} />
      </>
    )
  )
  const first = new PerspectiveCamera()
  first.rotation.set(0.1, 0.2, 0.3)
  flushSync(() => state!.set({ camera: first }))
  await expect.poll(() => observedCamera).toBe(first)
  const replacement = new PerspectiveCamera()
  replacement.rotation.set(0.5, -0.4, 0.2)
  flushSync(() => state!.set({ camera: replacement }))
  await expect.poll(() => observedCamera).toBe(replacement)
  state!.advance(performance.now())
  expect(replacement.rotation.x).toBeCloseTo(0.5)
  expect(replacement.rotation.y).toBeCloseTo(-0.4)
  expect(replacement.rotation.z).toBeCloseTo(0.2)
})
