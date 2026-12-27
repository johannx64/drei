import * as React from 'react'
import { createRoot, extend, flushSync } from '@react-three/fiber/legacy'
import { Box3, BoxGeometry, Group, Mesh, PlaneGeometry, Vector3, WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Resize } from '../../src/core/Staging/Resize/Resize'

extend({ Group, Mesh, BoxGeometry, PlaneGeometry })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('normal geometry is scaled by its largest dimension', () => {
  const ref = React.createRef<Group>()
  flushSync(() =>
    root.render(
      <Resize ref={ref}>
        <mesh>
          <boxGeometry args={[4, 2, 1]} />
        </mesh>
      </Resize>
    )
  )
  expect(ref.current!.children[0].scale.toArray()).toEqual([0.25, 0.25, 0.25])
})

test('a flat mesh cannot be normalized along its zero-depth axis', () => {
  const ref = React.createRef<Group>()
  flushSync(() =>
    root.render(
      <Resize depth ref={ref}>
        <mesh>
          <planeGeometry args={[4, 2]} />
        </mesh>
      </Resize>
    )
  )
  expect(ref.current!.children[0].scale.toArray()).toEqual([1, 1, 1])
})

test('an empty bounding box yields identity scale', () => {
  const ref = React.createRef<Group>()
  flushSync(() => root.render(<Resize box3={new Box3()} ref={ref} />))
  expect(ref.current!.children[0].scale).toEqual(new Vector3(1, 1, 1))
})
