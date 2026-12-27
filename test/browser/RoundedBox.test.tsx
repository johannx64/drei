import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ExtrudeGeometry, Mesh, Vector3, WebGLRenderer } from 'three'
import { RoundedBox } from '../../src/core/Geometry/RoundedBox/RoundedBox'

extend({ Mesh, ExtrudeGeometry })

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

test.each([0.05, 0.5])('a thin rounded box keeps requested dimensions when radius is %s', (radius) => {
  const ref = React.createRef<Mesh>()
  flushSync(() => root.render(<RoundedBox ref={ref} args={[2, 1, 0.2]} radius={radius} />))
  ref.current!.geometry.computeBoundingBox()
  const size = ref.current!.geometry.boundingBox!.getSize(new Vector3())
  expect(size.x).toBeCloseTo(2, 3)
  expect(size.y).toBeCloseTo(1, 3)
  expect(size.z).toBeCloseTo(0.2, 3)
})
