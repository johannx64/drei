import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Group, WebGLRenderer } from 'three'
import { PresentationControls } from '../../src/core/Controls/PresentationControls/PresentationControls'

extend({ Group })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('global mode shows grab on the renderer canvas and restores the previous cursor', async () => {
  canvas.style.cursor = 'crosshair'
  flushSync(() => root.render(<PresentationControls global domElement={canvas} />))
  await expect.poll(() => canvas.style.cursor).toBe('grab')
  flushSync(() => root.render(null))
  await expect.poll(() => canvas.style.cursor).toBe('crosshair')
})

test('a separate global target restores both existing cursor styles', async () => {
  const target = document.createElement('div')
  document.body.append(target)
  target.style.cursor = 'help'
  canvas.style.cursor = 'crosshair'
  try {
    flushSync(() => root.render(<PresentationControls global domElement={target} />))
    await expect.poll(() => target.style.cursor).toBe('grab')
    flushSync(() => root.render(null))
    await expect.poll(() => target.style.cursor).toBe('help')
    expect(canvas.style.cursor).toBe('crosshair')
  } finally {
    target.remove()
  }
})
