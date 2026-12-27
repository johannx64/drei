import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, BoxGeometry, Group, Mesh, Vector3, WebGLRenderer } from 'three'
import { BBAnchor } from '../../src/core/Staging/BBAnchor/BBAnchor'

extend({ Group, Mesh, BoxGeometry })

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

test('uses the bounding-box center when geometry has an offset', async () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const geometry = new BoxGeometry(2, 2, 2).translate(4, 0, 0)
  const mesh = React.createRef<Mesh>()
  try {
    root.render(
      <>
        <Capture />
        <mesh ref={mesh} geometry={geometry}>
          <BBAnchor anchor={[1, 1, 1]} name="bb-anchor-test" />
        </mesh>
      </>
    )
    await expect.poll(() => !!state && state.scene.getObjectByName('bb-anchor-test')?.parent === state.scene).toBe(true)
    state!.advance(performance.now())
    const actual = state!.scene.getObjectByName('bb-anchor-test')!.getWorldPosition(new Vector3())
    const expected = new Box3().setFromObject(mesh.current!).max
    expect(actual.distanceTo(expected)).toBeLessThan(1e-6)
  } finally {
    geometry.dispose()
  }
})

test('converts the world bounding-box corner into the transformed parent space', async () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const group = React.createRef<Group>()
  const mesh = React.createRef<Mesh>()
  root.render(
    <>
      <Capture />
      <group ref={group} position={[6, 3, 1]} rotation-y={0.8} scale={2}>
        <mesh ref={mesh} position={[1, 2, 3]}>
          <boxGeometry args={[2, 4, 6]} />
          <BBAnchor anchor={[1, 1, 1]} name="bb-anchor-test" />
        </mesh>
      </group>
    </>
  )
  await expect
    .poll(() => !!group.current && state?.scene.getObjectByName('bb-anchor-test')?.parent === group.current)
    .toBe(true)
  state!.advance(performance.now())
  const actual = state!.scene.getObjectByName('bb-anchor-test')!.getWorldPosition(new Vector3())
  const expected = new Box3().setFromObject(mesh.current!).max
  expect(actual.distanceTo(expected)).toBeLessThan(1e-6)
})
