import * as React from 'react'
import { createRoot } from '@react-three/fiber/legacy'
import { PerspectiveCamera, WebGLRenderer } from 'three'
import type { ArcballControls as ArcballControlsImpl } from 'three/examples/jsm/controls/ArcballControls.js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ArcballControls } from '../../src/core/Controls/ArcballControls/ArcballControls'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let controls: ArcballControlsImpl | null

beforeEach(async () => {
  controls = null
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

test('change listeners follow a replacement camera even with a stable callback', async () => {
  const onChange = vi.fn()
  const first = new PerspectiveCamera()
  first.position.z = 5
  const second = new PerspectiveCamera()
  second.position.z = 10
  const capture = (value: ArcballControlsImpl | null) => {
    controls = value
  }
  root.render(<ArcballControls camera={first} onChange={onChange} ref={capture} />)
  await expect.poll(() => controls?.object).toBe(first)
  const previous = controls!
  root.render(<ArcballControls camera={second} onChange={onChange} ref={capture} />)
  await expect.poll(() => controls?.object).toBe(second)
  await new Promise((resolve) => requestAnimationFrame(resolve))
  onChange.mockClear()
  controls!.dispatchEvent({ type: 'change' })
  expect(onChange).toHaveBeenCalledTimes(1)
  previous.dispatchEvent({ type: 'change' })
  expect(onChange).toHaveBeenCalledTimes(1)
})
