import * as React from 'react'
import { createRoot, useThree, type RootState } from '@react-three/fiber/legacy'
import { PerspectiveCamera, WebGLRenderer } from 'three'
import { FlyControls as Impl } from 'three/examples/jsm/controls/FlyControls.js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FlyControls } from '../../src/core/Controls/FlyControls/FlyControls'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let state: RootState
let control: Impl | null
let onChange: ReturnType<typeof vi.fn>

function CaptureState() {
  state = useThree()
  return null
}

beforeEach(async () => {
  control = null
  onChange = vi.fn()
  canvas = document.createElement('canvas')
  document.body.appendChild(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', size: { width: 100, height: 100, top: 0, left: 0 } })
  root.render(
    <>
      <CaptureState />
      <FlyControls
        ref={(value) => {
          control = value
        }}
        onChange={onChange}
      />
    </>
  )
  await expect.poll(() => control?.object).toBe(state?.camera)
  await expect.poll(() => Boolean(control?.domElement)).toBe(true)
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('switching the active camera transfers the change event subscription', async () => {
  const old = control!
  const next = new PerspectiveCamera()
  state.set({ camera: next })
  await expect.poll(() => control?.object).toBe(next)
  await expect.poll(() => control?.domElement).toBe(canvas)

  onChange.mockClear()
  old.dispatchEvent({ type: 'change' })
  expect(onChange).not.toHaveBeenCalled()

  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }))
  try {
    control!.update(1)
  } finally {
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }))
  }
  expect(next.position.z).toBeLessThan(0)
  expect(onChange).toHaveBeenCalledTimes(1)
})
