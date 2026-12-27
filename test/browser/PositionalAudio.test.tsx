import * as React from 'react'
import { createRoot, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { PerspectiveCamera, PositionalAudio as Sound, WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PositionalAudio } from '../../src/core/Helpers/PositionalAudio/PositionalAudio'

extend({ PositionalAudio: Sound })

// An empty PCM waveform; no external assets or playback required.
const silence = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='
let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>
let state: RootState | undefined
let sound: Sound | null

function CaptureState() {
  state = useThree()
  return null
}

beforeEach(async () => {
  state = undefined
  sound = null
  canvas = document.createElement('canvas')
  document.body.appendChild(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'demand', size: { width: 100, height: 100, top: 0, left: 0 } })
  root.render(
    <>
      <CaptureState />
      <React.Suspense fallback={null}>
        <PositionalAudio
          ref={(value) => {
            sound = value
          }}
          url={silence}
        />
      </React.Suspense>
    </>
  )
  await expect.poll(() => sound?.listener.parent).toBe(state?.camera)
  await expect.poll(() => Boolean(sound?.buffer)).toBe(true)
})

afterEach(() => {
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test('moves the existing listener to the current camera without reloading the sound buffer', async () => {
  const initial = state!.camera
  const next = new PerspectiveCamera()
  const listener = sound!.listener
  const setBuffer = vi.spyOn(sound!, 'setBuffer')
  state!.set({ camera: next })
  await expect.poll(() => listener.parent).toBe(next)
  expect(sound!.listener).toBe(listener)
  expect(initial.children).not.toContain(listener)
  expect(setBuffer).not.toHaveBeenCalled()

  state!.set({ camera: initial })
  await expect.poll(() => listener.parent).toBe(initial)
  expect(next.children).not.toContain(listener)
  expect(setBuffer).not.toHaveBeenCalled()
})
