import * as React from 'react'
import { createRoot, flushSync, extend, useThree, type RootState } from '@react-three/fiber/legacy'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  Group,
  OrthographicCamera as ThreeOrtho,
  PerspectiveCamera as ThreePerspective,
  Scene,
  WebGLRenderer,
} from 'three'
import { PerspectiveCamera } from '../../src/core/Cameras/PerspectiveCamera/PerspectiveCamera'
import { OrthographicCamera } from '../../src/core/Cameras/OrthographicCamera/OrthographicCamera'

extend({ Group, OrthographicCamera: ThreeOrtho, PerspectiveCamera: ThreePerspective })

let canvas: HTMLCanvasElement
let renderer: WebGLRenderer
let root: ReturnType<typeof createRoot>

beforeEach(async () => {
  canvas = document.createElement('canvas')
  document.body.append(canvas)
  renderer = new WebGLRenderer({ canvas })
  root = createRoot(canvas)
  await root.configure({ gl: renderer, frameloop: 'never', dpr: 1, size: { width: 100, height: 80, top: 0, left: 0 } })
})

afterEach(() => {
  vi.restoreAllMocks()
  root.unmount()
  renderer.dispose()
  canvas.remove()
})

test.each([PerspectiveCamera, OrthographicCamera])(
  'a finite render-to-texture camera recaptures after resizing its target',
  (CameraComponent) => {
    let state: RootState
    function Capture() {
      state = useThree()
      return null
    }
    let captures = 0
    let width = 0
    const actual = renderer.render.bind(renderer)
    vi.spyOn(renderer, 'render').mockImplementation((scene, camera) => {
      const target = renderer.getRenderTarget()
      if (target) {
        captures++
        width = target.width
      }
      actual(scene as Scene, camera)
    })
    const render = (resolution: number) =>
      flushSync(() =>
        root.render(
          <>
            <Capture />
            <CameraComponent resolution={resolution} frames={1}>
              {() => null}
            </CameraComponent>
          </>
        )
      )
    render(16)
    state!.advance(performance.now())
    expect(captures).toBe(1)
    expect(width).toBe(16)
    state!.advance(performance.now())
    expect(captures).toBe(1)
    render(32)
    state!.advance(performance.now())
    expect(captures).toBe(2)
    expect(width).toBe(32)
  }
)
