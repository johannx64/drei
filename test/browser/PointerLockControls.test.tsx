import * as React from 'react'
import { createRoot } from '@react-three/fiber/legacy'
import { WebGLRenderer } from 'three'
import type { PointerLockControls as PointerLockControlsImpl } from 'three/examples/jsm/controls/PointerLockControls.js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PointerLockControls } from '../../src/core/Controls/PointerLockControls/PointerLockControls'

let canvas: HTMLCanvasElement
let trigger: HTMLButtonElement
let target: HTMLDivElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let controls: PointerLockControlsImpl | null

function render(enabled: boolean, domElement: HTMLElement = canvas) {
  root.render(
    <PointerLockControls
      ref={(value) => {
        controls = value
      }}
      enabled={enabled}
      domElement={domElement}
      selector="#pointer-lock-test-trigger"
    />
  )
}

beforeEach(async () => {
  controls = null
  canvas = document.createElement('canvas')
  trigger = document.createElement('button')
  trigger.id = 'pointer-lock-test-trigger'
  target = document.createElement('div')
  document.body.append(canvas, trigger, target)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
  trigger.remove()
  target.remove()
  vi.restoreAllMocks()
})

test('a disabled control never requests pointer lock from its click selector', async () => {
  render(false)
  await expect.poll(() => controls).not.toBeNull()
  const lock = vi.spyOn(controls!, 'lock').mockImplementation(() => {})
  await new Promise((resolve) => requestAnimationFrame(resolve))
  trigger.click()
  expect(lock).not.toHaveBeenCalled()
  render(true)
  await expect.poll(() => controls?.domElement).toBe(canvas)
  trigger.click()
  expect(lock).toHaveBeenCalledTimes(1)
  render(false)
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  trigger.click()
  expect(lock).toHaveBeenCalledTimes(1)
})

test('changing domElement reconnects the current controls', async () => {
  render(true)
  await expect.poll(() => controls?.domElement).toBe(canvas)
  render(true, target)
  await expect.poll(() => controls?.domElement).toBe(target)
})
