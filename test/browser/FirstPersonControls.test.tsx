import * as React from 'react'
import { createRoot, useThree, type RootState } from '@react-three/fiber/legacy'
import { PerspectiveCamera, WebGLRenderer } from 'three'
import { FirstPersonControls as Impl } from 'three/examples/jsm/controls/FirstPersonControls.js'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { FirstPersonControls } from '../../src/core/Controls/FirstPersonControls/FirstPersonControls'

let canvas: HTMLCanvasElement
let target: HTMLDivElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let state: RootState
let control: Impl | null

function CaptureState() {
  state = useThree()
  return null
}

function Scene({ domElement, active = true }: { domElement?: HTMLElement; active?: boolean }) {
  return (
    <>
      <CaptureState />
      {active && (
        <FirstPersonControls
          domElement={domElement}
          ref={(value) => {
            control = value
          }}
        />
      )}
    </>
  )
}

beforeEach(async () => {
  control = null
  canvas = document.createElement('canvas')
  target = document.createElement('div')
  document.body.append(canvas, target)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', size: { width: 100, height: 100, top: 0, left: 0 } })
  root.render(<Scene domElement={canvas} />)
  await expect.poll(() => control?.domElement).toBe(canvas)
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
  target.remove()
})

function move(controls: Impl[]) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }))
  try {
    controls.forEach((item) => item.update(1))
  } finally {
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }))
  }
}

test('switching camera transfers keyboard input to the new camera', async () => {
  const old = control!
  const original = old.object.position.clone()
  const next = new PerspectiveCamera()
  state.set({ camera: next })
  await expect.poll(() => control?.object).toBe(next)
  await expect.poll(() => control?.domElement).toBe(canvas)
  move([control!, old])
  expect(next.position.z).toBeLessThan(0)
  expect(old.object.position.equals(original)).toBe(true)
})

test('changing and unmounting the input element removes listeners and restores touch action', async () => {
  const old = control!
  const original = old.object.position.clone()
  root.render(<Scene domElement={target} />)
  await expect.poll(() => control?.domElement).toBe(target)
  expect(control).toBe(old)
  expect(canvas.style.touchAction).toBe('')
  expect(target.style.touchAction).toBe('none')

  root.render(<Scene active={false} />)
  await expect.poll(() => control).toBeNull()
  await expect.poll(() => target.style.touchAction).toBe('')
  move([old])
  expect(old.object.position.equals(original)).toBe(true)
})
