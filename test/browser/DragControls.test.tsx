import * as React from 'react'
import { createRoot, extend, flushSync } from '@react-three/fiber/legacy'
import { Group, Matrix4, PerspectiveCamera, Ray, Vector3, WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { DragControls } from '../../src/core/Controls/DragControls/DragControls'

extend({ Group })
let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  const camera = new PerspectiveCamera()
  camera.position.z = 10
  root = createRoot(canvas)
  await root.configure({ gl: renderer, camera, frameloop: 'never', size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test.each([true, false])(
  'dragging within a rotated and scaled group produces correct local and world matrices (autoTransform=%s)',
  (autoTransform) => {
    const ref = React.createRef<Group>()
    let result: Matrix4[] | undefined
    flushSync(() =>
      root.render(
        <group position={[3, 0, 0]} scale={2} rotation-z={Math.PI / 2}>
          <DragControls
            ref={ref}
            autoTransform={autoTransform}
            onDrag={(...matrices) => {
              result = matrices.map((matrix) => matrix.clone())
            }}
          >
            <group />
          </DragControls>
        </group>
      )
    )
    const group = ref.current!
    group.updateWorldMatrix(true, false)
    // Exercise the actual Fiber pointer handlers with deterministic world-space intersection rays.
    const handlers = (group as any).__r3f.handlers
    const target = { setPointerCapture: () => {}, releasePointerCapture: () => {} }
    handlers.onPointerDown({ pointerId: 1, point: new Vector3(3, 0, 0), stopPropagation: () => {}, target })
    handlers.onPointerMove({ pointerId: 1, ray: new Ray(new Vector3(3, 2, 10), new Vector3(0, 0, -1)) })
    handlers.onPointerUp({ pointerId: 1, target })
    expect(result).toBeDefined()
    expect(result![0].elements[12]).toBeCloseTo(1)
    expect(result![0].elements[13]).toBeCloseTo(0)
    expect(result![1].elements[12]).toBeCloseTo(1)
    expect(result![2].elements[12]).toBeCloseTo(3)
    expect(result![2].elements[13]).toBeCloseTo(2)
    expect(result![3].elements[12]).toBeCloseTo(0)
    expect(result![3].elements[13]).toBeCloseTo(2)
    expect(group.matrix.elements[12]).toBeCloseTo(autoTransform ? 1 : 0)
  }
)
