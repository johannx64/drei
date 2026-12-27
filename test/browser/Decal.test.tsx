import * as React from 'react'
import { createRoot, flushSync, extend, useThree } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Mesh, PlaneGeometry, MeshBasicMaterial, Vector3, WebGLRenderer } from 'three'
import { Decal } from '../../src/core/Geometry/Decal/Decal'

extend({ Mesh, PlaneGeometry, MeshBasicMaterial })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 120, height: 80, top: 0, left: 0 } })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('removing explicit position and scale restores the default decal bounds', () => {
  const ref = React.createRef<Mesh>()
  const render = (explicit: boolean) =>
    flushSync(() =>
      root.render(
        <mesh>
          <planeGeometry args={[10, 10]} />
          <Decal
            ref={ref}
            rotation={[0, 0, 0]}
            {...(explicit ? { position: [2, 0, 0] as [number, number, number], scale: 2 } : {})}
          />
        </mesh>
      )
    )
  render(true)
  ref.current!.geometry.computeBoundingBox()
  const before = ref.current!.geometry.boundingBox!
  expect(before.getSize(new Vector3()).x).toBeCloseTo(2)
  expect(before.getCenter(new Vector3()).x).toBeCloseTo(2)
  render(false)
  ref.current!.geometry.computeBoundingBox()
  const after = ref.current!.geometry.boundingBox!
  expect(after.getSize(new Vector3()).x).toBeCloseTo(1)
  expect(after.getCenter(new Vector3()).x).toBeCloseTo(0)
})
