import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Group, Scene, WebGLRenderer, type Texture } from 'three'
import { CubeCamera } from '../../src/core/Cameras/CubeCamera/CubeCamera'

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

test('a finite cube capture renders again when resolution changes', () => {
  let state: RootState
  let texture: Texture
  function Capture() {
    state = useThree()
    return null
  }
  const render = (resolution: number) =>
    flushSync(() =>
      root.render(
        <>
          <Capture />
          <CubeCamera frames={1} resolution={resolution}>
            {(next) => {
              texture = next
              return null
            }}
          </CubeCamera>
        </>
      )
    )
  let captures = 0
  const actual = renderer.render.bind(renderer)
  vi.spyOn(renderer, 'render').mockImplementation((scene, camera) => {
    if (renderer.getRenderTarget() && (renderer.getRenderTarget() as any).isWebGLCubeRenderTarget) captures++
    actual(scene as Scene, camera)
  })
  render(16)
  state!.advance(performance.now())
  expect(captures).toBe(6)
  state!.advance(performance.now())
  expect(captures).toBe(6)
  const old = texture!
  render(32)
  expect(texture!).not.toBe(old)
  expect(texture!.image[0].width).toBe(32)
  state!.advance(performance.now())
  expect(captures).toBe(12)
})
