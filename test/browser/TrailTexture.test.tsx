import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Texture, Vector2, WebGLRenderer } from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { useTrailTexture } from '../../src/core/Textures/TrailTexture/TrailTexture'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas, preserveDrawingBuffer: true })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('all expired trail samples vanish in the same update', () => {
  let state: RootState
  let texture: Texture
  let onMove: ReturnType<typeof useTrailTexture>[1]
  function Capture() {
    state = useThree()
    ;[texture, onMove] = useTrailTexture({ size: 32, radius: 0.3, maxAge: 100, intensity: 1 })
    return null
  }
  const move = (x: number, y: number) => onMove!({ uv: new Vector2(x, y) } as ThreeEvent<PointerEvent>)
  const pixel = (x: number, y: number) => texture!.image.getContext('2d').getImageData(x, y, 1, 1).data[0]
  flushSync(() => root.render(<Capture />))
  state!.advance(1000)
  move(0.2, 0.2)
  move(0.5, 0.5)
  move(0.8, 0.8)
  state!.advance(1040)
  expect(pixel(16, 16)).toBeGreaterThan(0)
  state!.advance(1240)
  expect(pixel(16, 16)).toBe(0)
})
