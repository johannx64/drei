import * as React from 'react'
import { createRoot, useThree, type RootState } from '@react-three/fiber/legacy'
import { WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { AdaptiveDpr } from '../../src/core/Performance/AdaptiveDpr/AdaptiveDpr'

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let state: RootState | undefined

function CaptureState() {
  state = useThree()
  return null
}

function Scene({ pixelated, active = true }: { pixelated: boolean; active?: boolean }) {
  return (
    <>
      <CaptureState />
      {active && <AdaptiveDpr pixelated={pixelated} />}
    </>
  )
}

beforeEach(async () => {
  state = undefined
  canvas = document.createElement('canvas')
  canvas.style.imageRendering = 'crisp-edges'
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({
    gl: renderer,
    frameloop: 'never',
    dpr: 2,
    size: { width: 100, height: 100, top: 0, left: 0 },
  })
  root.render(<Scene pixelated={false} />)
  await expect.poll(() => state?.viewport.dpr).toBe(2)
  state!.set({ performance: { ...state!.performance, current: 0.5 } })
  await expect.poll(() => state!.get().viewport.dpr).toBe(1)
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('pixelated can be enabled and disabled without a performance change', async () => {
  expect(canvas.style.imageRendering).toBe('crisp-edges')
  root.render(<Scene pixelated />)
  await expect.poll(() => canvas.style.imageRendering).toBe('pixelated')
  expect(state!.get().viewport.dpr).toBe(1)
  root.render(<Scene pixelated={false} />)
  await expect.poll(() => canvas.style.imageRendering).toBe('crisp-edges')
  expect(state!.get().viewport.dpr).toBe(1)
})

test('performance recovery and removal restore DPR and original canvas style', async () => {
  root.render(<Scene pixelated />)
  await expect.poll(() => canvas.style.imageRendering).toBe('pixelated')
  state!.set({ performance: { ...state!.get().performance, current: 1 } })
  await expect.poll(() => canvas.style.imageRendering).toBe('auto')
  await expect.poll(() => state!.get().viewport.dpr).toBe(2)
  state!.set({ performance: { ...state!.get().performance, current: 0.5 } })
  await expect.poll(() => canvas.style.imageRendering).toBe('pixelated')
  await expect.poll(() => state!.get().viewport.dpr).toBe(1)
  root.render(<Scene pixelated active={false} />)
  await expect.poll(() => canvas.style.imageRendering).toBe('crisp-edges')
  await expect.poll(() => state!.get().viewport.dpr).toBe(2)
})
