import * as React from 'react'
import { createRoot, flushSync, extend, useThree } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { BoxGeometry, Group, Mesh, WebGLRenderer } from 'three'
import { Center, type OnCenterCallbackProps } from '../../src/core/Staging/Center/Center'

extend({ Group, BoxGeometry, Mesh })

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

test('empty content with edge alignment stays finite and has zero dimensions', () => {
  const ref = React.createRef<Group>()
  let measured: OnCenterCallbackProps | undefined
  flushSync(() =>
    root.render(
      <Center
        top
        left
        front
        ref={ref}
        onCentered={(result) => {
          measured = result
        }}
      />
    )
  )
  expect(ref.current!.children[0].position.length()).toBe(0)
  expect([measured!.width, measured!.height, measured!.depth]).toEqual([0, 0, 0])
})

test('normal top and left alignment keeps the expected offset and size', () => {
  const ref = React.createRef<Group>()
  let measured: OnCenterCallbackProps | undefined
  flushSync(() =>
    root.render(
      <Center
        top
        left
        ref={ref}
        onCentered={(result) => {
          measured = result
        }}
      >
        <mesh>
          <boxGeometry args={[4, 2, 6]} />
        </mesh>
      </Center>
    )
  )
  expect(ref.current!.children[0].position.toArray()).toEqual([-2, 1, 0])
  expect([measured!.width, measured!.height, measured!.depth]).toEqual([4, 2, 6])
})
