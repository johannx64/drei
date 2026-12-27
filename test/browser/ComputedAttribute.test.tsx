import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, WebGLRenderer } from 'three'
import { ComputedAttribute } from '../../src/core/Helpers/ComputedAttribute/ComputedAttribute'

extend({ Mesh, MeshBasicMaterial, PlaneGeometry })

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

test('recomputing a color attribute uploads the new values to WebGL', () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const red = (geometry: BufferGeometry) =>
    new Float32BufferAttribute(Array.from({ length: geometry.attributes.position.count }, () => [1, 0, 0]).flat(), 3)
  const blue = (geometry: BufferGeometry) =>
    new Float32BufferAttribute(Array.from({ length: geometry.attributes.position.count }, () => [0, 0, 1]).flat(), 3)
  const render = (compute: typeof red) =>
    flushSync(() =>
      root.render(
        <>
          <Capture />
          <mesh>
            <planeGeometry args={[4, 4]}>
              <ComputedAttribute name="color" compute={compute} />
            </planeGeometry>
            <meshBasicMaterial vertexColors />
          </mesh>
        </>
      )
    )
  function readCenter() {
    const out = new Uint8Array(4)
    const gl = renderer.getContext()
    gl.readPixels(50, 50, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out)
    return out
  }
  render(red)
  state!.advance(performance.now())
  const before = readCenter()
  expect(before[0]).toBeGreaterThan(200)
  expect(before[2]).toBeLessThan(40)
  render(blue)
  state!.advance(performance.now())
  const after = readCenter()
  expect(after[2]).toBeGreaterThan(200)
  expect(after[0]).toBeLessThan(40)
})
