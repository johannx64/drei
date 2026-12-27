import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  BoxGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  WebGLRenderer,
} from 'three'
import { Instance, Instances } from '../../src/core/Helpers/Instances/Instances'

extend({ BoxGeometry, Group, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial })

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

test('increasing the limit grows the real instance matrix and color buffers', async () => {
  let state: RootState
  const ref = React.createRef<InstancedMesh>()
  function Capture() {
    state = useThree()
    return null
  }
  const render = (limit: number) =>
    root.render(
      <>
        <Capture />
        <Instances limit={limit} ref={ref}>
          <boxGeometry />
          <meshBasicMaterial />
          <Instance position={[1, 0, 0]} />
          <Instance position={[2, 0, 0]} />
          <Instance position={[3, 0, 0]} />
        </Instances>
      </>
    )
  render(1)
  await expect.poll(() => ref.current?.userData.instances.length).toBe(3)
  state!.advance(performance.now())
  expect(ref.current!.count).toBe(1)
  expect(ref.current!.instanceMatrix.count).toBe(1)
  ref.current!.computeBoundingBox()
  render(3)
  await expect.poll(() => ref.current?.userData.limit).toBe(3)
  state!.advance(performance.now())
  expect(ref.current!.count).toBe(3)
  expect(ref.current!.instanceMatrix.count).toBe(3)
  expect(ref.current!.instanceColor!.count).toBe(3)
  const matrix = new Matrix4()
  ref.current!.getMatrixAt(2, matrix)
  expect(matrix.elements[12]).toBeCloseTo(3)
  expect(ref.current!.boundingBox!.max.x).toBeCloseTo(3.5)
})
