import * as React from 'react'
import { createRoot } from '@react-three/fiber/legacy'
import { WebGLRenderer } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three/addons/controls/OrbitControls.js'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { OrbitControls } from '../../src/core/Controls/OrbitControls/OrbitControls'

let canvas: HTMLCanvasElement
let keyboard: HTMLDivElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let controlsRef: React.RefObject<OrbitControlsImpl | null>

function render(keyEvents: boolean | HTMLElement) {
  root.render(
    <OrbitControls ref={controlsRef} keyEvents={keyEvents} enableDamping={false} keyPanSpeed={keyEvents ? 7 : 13} />
  )
}

function arrow(element: HTMLElement) {
  element.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true, cancelable: true }))
}

beforeEach(async () => {
  controlsRef = React.createRef<OrbitControlsImpl>()
  canvas = document.createElement('canvas')
  canvas.style.width = canvas.style.height = '200px'
  keyboard = document.createElement('div')
  document.body.append(canvas, keyboard)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', size: { width: 200, height: 200, top: 0, left: 0 } })
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
  keyboard.remove()
})

test('keyEvents=true pans on the canvas', async () => {
  render(true)
  await expect.poll(() => controlsRef.current?.domElement).toBe(canvas)
  const initial = controlsRef.current!.target.clone()
  arrow(canvas)
  expect(controlsRef.current!.target.distanceTo(initial)).toBeGreaterThan(0.01)
})

test('a separate keyboard target receives only key input and is detached when changed', async () => {
  render(keyboard)
  await expect.poll(() => controlsRef.current?.domElement).toBe(canvas)
  expect(keyboard.style.touchAction).toBe('')
  const initial = controlsRef.current!.target.clone()
  arrow(keyboard)
  expect(controlsRef.current!.target.distanceTo(initial)).toBeGreaterThan(0.01)
  render(false)
  await expect.poll(() => controlsRef.current?.keyPanSpeed).toBe(13)
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const after = controlsRef.current!.target.clone()
  arrow(keyboard)
  expect(controlsRef.current!.target.distanceTo(after)).toBe(0)
})
