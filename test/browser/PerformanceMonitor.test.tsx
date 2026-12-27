import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { WebGLRenderer } from 'three'
import { PerformanceMonitor } from '../../src/core/Performance/PerformanceMonitor/PerformanceMonitor'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas, preserveDrawingBuffer: true })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 100, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('two frames separated by 20 ms represent 50 FPS, not 100', () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const onIncline = vi.fn()
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <PerformanceMonitor iterations={1} ms={20} bounds={() => [0, 40]} onIncline={onIncline} />
      </>
    )
  )
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  state!.advance(1000)
  now.mockReturnValue(1020)
  state!.advance(1020)
  expect(onIncline).toHaveBeenCalledTimes(1)
  expect(onIncline.mock.calls[0][0].fps).toBe(50)
})

test('the change callback is not fired when factor is already saturated', () => {
  let state: RootState
  function Capture() {
    state = useThree()
    return null
  }
  const onChange = vi.fn()
  const onIncline = vi.fn()
  flushSync(() =>
    root.render(
      <>
        <Capture />
        <PerformanceMonitor
          factor={1}
          iterations={1}
          ms={20}
          bounds={() => [0, 40]}
          onChange={onChange}
          onIncline={onIncline}
        />
      </>
    )
  )
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
  state!.advance(1000)
  now.mockReturnValue(1020)
  state!.advance(1020)
  expect(onIncline).toHaveBeenCalledTimes(1)
  expect(onChange).not.toHaveBeenCalled()
})
