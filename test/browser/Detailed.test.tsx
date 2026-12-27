import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Group, LOD, Mesh, WebGLRenderer } from 'three'
import { Detailed } from '../../src/core/Geometry/Detailed/Detailed'

extend({ Group, LOD, Mesh })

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

test('LOD levels use the provided distance ordering rather than child array order', () => {
  const lod = React.createRef<LOD>()
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <Detailed ref={lod} distances={[10, 0]}>
          <mesh name="far" />
          <mesh name="near" />
        </Detailed>
      </>
    )
  )
  expect(lod.current!.levels.map((entry) => entry.distance)).toEqual([0, 10])
  state!.camera.position.set(0, 0, 5)
  state!.advance(performance.now())
  expect(lod.current!.getObjectByName('near')!.visible).toBe(true)
  expect(lod.current!.getObjectByName('far')!.visible).toBe(false)
})
