import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Group, LineCurve3, Vector3, WebGLRenderer } from 'three'
import { MotionPathControls, type MotionPathRef } from '../../src/core/Controls/MotionPathControls/MotionPathControls'

extend({ Group })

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

test('a non-looping path initialized at offset one starts at the endpoint', () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const motion = React.createRef<MotionPathRef>()
  const target = React.createRef<Group>()
  const curves = [new LineCurve3(new Vector3(0, 0, 0), new Vector3(10, 0, 0))]
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <group ref={target} />
        <MotionPathControls ref={motion} object={target} curves={curves} offset={1} loop={false} />
      </>
    )
  )
  state!.advance(performance.now())
  expect(motion.current!.motion.offset).toBeCloseTo(1, 5)
  expect(target.current!.position.x).toBeCloseTo(10, 5)
  expect(motion.current!.motion.next.x).toBeCloseTo(10, 5)
})
