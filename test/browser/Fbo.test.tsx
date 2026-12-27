import * as React from 'react'
import { createRoot, flushSync, extend, useThree } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { WebGLRenderer, WebGLRenderTarget } from 'three'
import { Fbo } from '../../src/core/Portal/Fbo/Fbo'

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

test('fullscreen Fbo forwards render-target settings without a width', () => {
  const ref = React.createRef<WebGLRenderTarget>()
  flushSync(() => root.render(<Fbo ref={ref} samples={4} stencilBuffer />))
  expect(ref.current!.width).toBe(120)
  expect(ref.current!.height).toBe(80)
  expect(ref.current!.samples).toBe(4)
  expect(ref.current!.stencilBuffer).toBe(true)
})

test('changing multisampling from four to zero disables multisampling', () => {
  const ref = React.createRef<WebGLRenderTarget>()
  flushSync(() => root.render(<Fbo ref={ref} width={40} height={20} samples={4} />))
  expect(ref.current!.samples).toBe(4)
  const original = ref.current
  let disposals = 0
  original!.addEventListener('dispose', () => {
    disposals++
  })
  flushSync(() => root.render(<Fbo ref={ref} width={40} height={20} samples={0} />))
  expect(ref.current).toBe(original)
  expect(ref.current!.samples).toBe(0)
  expect(disposals).toBe(1)
})
