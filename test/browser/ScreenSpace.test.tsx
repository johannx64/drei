import * as React from 'react'
import { createRoot, flushSync, extend, useThree } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Group, PerspectiveCamera, Quaternion, Vector3, WebGLRenderer } from 'three'
import { ScreenSpace } from '../../src/core/UI/ScreenSpace/ScreenSpace'

extend({ Group })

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

test('captures the world pose of a camera under a transformed rig', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, 0, 5)
  const rig = new Group()
  rig.position.set(3, 1, -2)
  rig.rotation.y = Math.PI / 3
  rig.add(camera)
  const ref = React.createRef<Group>()
  let state: ReturnType<typeof useThree> | undefined
  function Capture() {
    state = useThree()
    return null
  }
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <ScreenSpace ref={ref} depth={1} />
      </>
    )
  )
  state!.set({ camera })
  state!.advance(performance.now())
  expect(ref.current!.getWorldPosition(new Vector3()).distanceTo(camera.getWorldPosition(new Vector3()))).toBeLessThan(
    1e-6
  )
  expect(
    ref.current!.getWorldQuaternion(new Quaternion()).angleTo(camera.getWorldQuaternion(new Quaternion()))
  ).toBeLessThan(1e-6)
})

test('tracks the world camera pose even within a transformed group', () => {
  const ref = React.createRef<Group>()
  let state: ReturnType<typeof useThree> | undefined
  function Capture() {
    state = useThree()
    return null
  }
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <group position={[10, 2, 1]} rotation-y={0.5}>
          <ScreenSpace ref={ref} depth={1} />
        </group>
      </>
    )
  )
  state!.advance(performance.now())
  const camera = state!.camera
  expect(ref.current!.getWorldPosition(new Vector3()).distanceTo(camera.getWorldPosition(new Vector3()))).toBeLessThan(
    1e-6
  )
  expect(
    ref.current!.getWorldQuaternion(new Quaternion()).angleTo(camera.getWorldQuaternion(new Quaternion()))
  ).toBeLessThan(1e-6)
})
